import { createHash, randomBytes } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, mkdtemp, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as tus from 'tus-js-client';
import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { makeSessionValue } from '../auth/session';
import { bearerValide } from './acces';
import { cheminFichier, creerDepot, listerDepots, lireDepot, marquer, nomSur } from './store';
import { serveurTus } from './tus';

const racine = await mkdtemp(join(tmpdir(), 'canon-depot-'));
afterAll(() => rm(racine, { recursive: true, force: true }));

let n = 0;
beforeEach(() => {
	process.env.CANON_INBOX_DIR = join(racine, `inbox-${n++}`);
});

/** Dépose un faux fichier fini là où tus l'aurait mis. */
async function faussementEnvoye(contenu: Buffer, id = randomBytes(16).toString('hex')) {
	const dir = join(process.env.CANON_INBOX_DIR!, '.tus');
	await mkdir(dir, { recursive: true });
	await writeFile(join(dir, id), contenu);
	await writeFile(join(dir, `${id}.json`), JSON.stringify({ id, size: contenu.length, offset: contenu.length }));
	return id;
}

describe('creerDepot', () => {
	it('crée un dépôt nouveau, nom nettoyé, depot.json présent', async () => {
		const d = await creerDepot({ nom: '  Tante Marie ', note: 'Photo du mariage de 1952', fichiers: [] });
		expect(d.nom).toBe('Tante Marie');
		expect(d.statut).toBe('nouveau');
		expect(d.id).toMatch(/^\d{8}-\d{6}-[0-9a-f]{6}$/);
		const json = JSON.parse(await readFile(join(process.env.CANON_INBOX_DIR!, d.id, 'depot.json'), 'utf8'));
		expect(json.note).toBe('Photo du mariage de 1952');
	});

	it('refuse un nom vide ou blanc, un dépôt vide', async () => {
		await expect(creerDepot({ nom: '   ', note: 'x', fichiers: [] })).rejects.toThrow('nom_requis');
		await expect(creerDepot({ nom: '', note: 'x', fichiers: [] })).rejects.toThrow('nom_requis');
		await expect(creerDepot({ nom: 'Marie', note: '  ', fichiers: [] })).rejects.toThrow('depot_vide');
	});

	it('déplace les fichiers finis, garde le nom, suffixe les collisions', async () => {
		const a = await faussementEnvoye(Buffer.from('un'));
		const b = await faussementEnvoye(Buffer.from('deux'));
		const d = await creerDepot({
			nom: 'Marie',
			note: '',
			fichiers: [
				{ uploadId: a, nomFichier: 'mariage.jpg', taille: 2, type: 'image/jpeg' },
				{ uploadId: b, nomFichier: '..\\..\\mariage.jpg', taille: 4, type: 'image/jpeg' }
			],
			lien: { table: 'events', id: 'naissance-andre' }
		});
		expect(d.fichiers.map((f) => f.nomFichier)).toEqual(['mariage.jpg', 'mariage (2).jpg']);
		expect(d.fichiers[1].taille).toBe(4);
		expect(d.lien).toEqual({ table: 'events', id: 'naissance-andre' });
		expect(await readFile(join(process.env.CANON_INBOX_DIR!, d.id, 'mariage (2).jpg'), 'utf8')).toBe('deux');
		expect(await readdir(join(process.env.CANON_INBOX_DIR!, '.tus'))).toEqual([]);
		expect((await lireDepot(d.id))?.lien?.id).toBe('naissance-andre');
	});

	it('se rattache à une photo ou à un objet', async () => {
		for (const table of ['documents', 'objets'] as const)
			expect((await creerDepot({ nom: 'M', note: 'x', fichiers: [], lien: { table, id: 'e1' } })).lien).toEqual({ table, id: 'e1' });
	});

	it('refuse un envoi inconnu, incomplet, ou un lien invalide', async () => {
		await expect(
			creerDepot({ nom: 'M', note: '', fichiers: [{ uploadId: 'abcdefabcdefabcdef', nomFichier: 'a', taille: 1, type: '' }] })
		).rejects.toThrow('fichier_introuvable');
		const id = randomBytes(16).toString('hex');
		await faussementEnvoye(Buffer.from('abc'), id);
		await writeFile(join(process.env.CANON_INBOX_DIR!, '.tus', `${id}.json`), JSON.stringify({ size: 99 }));
		await expect(
			creerDepot({ nom: 'M', note: '', fichiers: [{ uploadId: id, nomFichier: 'a', taille: 3, type: '' }] })
		).rejects.toThrow('fichier_incomplet');
		await expect(
			creerDepot({ nom: 'M', note: 'x', fichiers: [], lien: { table: 'users' as never, id: 'x' } })
		).rejects.toThrow('lien_invalide');
	});
});

describe('boîte de réception', () => {
	it('liste, filtre par statut, marque', async () => {
		const a = await creerDepot({ nom: 'A', note: 'a', fichiers: [] });
		await new Promise((r) => setTimeout(r, 1100));
		const b = await creerDepot({ nom: 'B', note: 'b', fichiers: [] });
		await marquer(a.id, 'telecharge');
		expect((await listerDepots('nouveau')).map((d) => d.id)).toEqual([b.id]);
		expect((await listerDepots()).map((d) => d.id)).toEqual([a.id, b.id]);
		await expect(marquer('inconnu', 'traite')).rejects.toThrow('depot_introuvable');
	});

	it('ne sert que les fichiers listés, jamais un chemin', async () => {
		const f = await faussementEnvoye(Buffer.from('x'));
		const d = await creerDepot({ nom: 'A', note: '', fichiers: [{ uploadId: f, nomFichier: 'a.txt', taille: 1, type: '' }] });
		expect(await cheminFichier(d.id, 'a.txt')).toContain('a.txt');
		await expect(cheminFichier(d.id, '../depot.json')).rejects.toThrow('chemin_invalide');
		await expect(cheminFichier(d.id, 'depot.json')).rejects.toThrow('fichier_introuvable');
		await expect(cheminFichier('../..', 'a.txt')).rejects.toThrow('chemin_invalide');
	});

	it('nomSur : sans séparateur ni points de tête', () => {
		expect(nomSur('../../etc/passwd')).toBe('passwd');
		expect(nomSur('C:\\x\\photo 1.jpg')).toBe('photo 1.jpg');
		expect(nomSur('..')).toBe('fichier');
		expect(nomSur('')).toBe('fichier');
		expect(nomSur('Mariage 1952...pdf')).toBe('Mariage 1952.pdf');
	});

	it('nomSur : noms réservés de Windows préfixés, avec ou sans extension, quelle que soit la casse', () => {
		for (const brut of ['CON', 'prn', 'Aux.txt', 'NUL.tar.gz', 'com1', 'COM9.jpg', 'lpt3', 'LPT9.pdf'])
			expect(nomSur(brut), brut).toBe(`_${brut}`);
		for (const ok of ['console.txt', 'COM0', 'com10', 'lpt', 'ma con.txt']) expect(nomSur(ok), ok).toBe(ok);
	});

	it('un nom à points multiples est stocké, listé et servi', async () => {
		const f = await faussementEnvoye(Buffer.from('x'));
		const d = await creerDepot({ nom: 'A', note: '', fichiers: [{ uploadId: f, nomFichier: 'Mariage 1952...pdf', taille: 1, type: '' }] });
		const nom = d.fichiers[0].nomFichier;
		expect(nom).toBe('Mariage 1952.pdf');
		expect((await listerDepots())[0].fichiers[0].nomFichier).toBe(nom);
		expect(await cheminFichier(d.id, nom)).toContain(nom);
	});

	it('refuse deux fois le même envoi dans un dépôt', async () => {
		const f = await faussementEnvoye(Buffer.from('x'));
		const un = { uploadId: f, nomFichier: 'a', taille: 1, type: '' };
		await expect(creerDepot({ nom: 'A', note: '', fichiers: [un, { ...un, nomFichier: 'b' }] })).rejects.toThrow('fichier_double');
	});
});

describe('accès', () => {
	it('bearerValide : jeton exact, jamais sans jeton serveur', () => {
		expect(bearerValide('Bearer secret', 'secret')).toBe(true);
		expect(bearerValide('Bearer faux', 'secret')).toBe(false);
		expect(bearerValide(null, 'secret')).toBe(false);
		expect(bearerValide('Bearer ', 'secret')).toBe(false);
		expect(bearerValide('Bearer secret', undefined)).toBe(false);
		expect(bearerValide('Bearer ', '')).toBe(false);
	});

	async function appeler(chemin: string, init: RequestInit & { cookie?: boolean; token?: string; ouvert?: boolean } = {}) {
		const { handle } = await import('../../../hooks.server');
		process.env.CANON_SESSION_SECRET = 's';
		if (init.ouvert) delete process.env.CANON_ACCESS_CODE;
		else process.env.CANON_ACCESS_CODE = 'code';
		process.env.CANON_ADMIN_TOKEN = 'jeton';
		const headers = new Headers(init.headers);
		if (init.token) headers.set('authorization', `Bearer ${init.token}`);
		const request = new Request(`http://localhost${chemin}`, { ...init, headers });
		if (init.cookie) headers.set('cookie', `canon_session=${makeSessionValue('s')}`);
		const url = new URL(request.url);
		const jar = new Map(
			(headers.get('cookie') ?? '').split('; ').filter(Boolean).map((c) => [c.split('=')[0], c.slice(c.indexOf('=') + 1)])
		);
		return handle({
			event: { url, request: new Request(request, { headers }), cookies: { get: (k: string) => jar.get(k) }, locals: {} } as never,
			resolve: async () => new Response('ok')
		});
	}

	it('POST /api/depot sans session : 401 ; GET /api/inbox sans jeton : 401', async () => {
		expect((await appeler('/api/depot', { method: 'POST' })).status).toBe(401);
		expect((await appeler('/api/inbox')).status).toBe(401);
		expect((await appeler('/api/inbox', { token: 'faux' })).status).toBe(401);
		expect((await appeler('/api/inbox', { token: 'jeton' })).status).toBe(200);
		expect((await appeler('/api/depot', { method: 'POST', cookie: true })).status).toBe(200);
		// le cookie ne donne pas accès à la boîte
		expect((await appeler('/api/inbox', { cookie: true })).status).toBe(401);
	});

	it('sans CANON_ACCESS_CODE le site est ouvert, la boîte reste fermée', async () => {
		expect((await appeler('/api/depot', { method: 'POST', ouvert: true })).status).toBe(200);
		expect((await appeler('/personnes/andre', { ouvert: true })).status).toBe(200);
		expect((await appeler('/api/inbox', { ouvert: true })).status).toBe(401);
		const r = await appeler('/robots.txt', { ouvert: true });
		expect(r.headers.get('x-robots-tag')).toBe('noindex');
	});

	it('la boîte reste fermée quelle que soit l’écriture du chemin', async () => {
		for (const chemin of ['/api/%69nbox', '/api/inbox%2F', '/API/INBOX', '/api/%69nbox/20261203-173000-abcdef/traite', '/api/inbox/x/y'])
			for (const ouvert of [true, false]) expect((await appeler(chemin, { ouvert })).status, chemin).toBe(401);
		expect((await appeler('/api/%zz', { ouvert: true })).status).toBe(400);
		expect((await appeler('/api/%69nbox', { ouvert: true, token: 'jeton' })).status).toBe(200);
	});

	it('chaque handler de /api/inbox refuse sans jeton, même si le hook était contourné', async () => {
		process.env.CANON_ADMIN_TOKEN = 'jeton';
		const sans = new Request('http://localhost/x');
		const liste = await import('../../../routes/api/inbox/+server');
		const fichier = await import('../../../routes/api/inbox/[id]/[fichier]/+server');
		const traite = await import('../../../routes/api/inbox/[id]/traite/+server');
		const params = { id: '20261203-173000-abcdef', fichier: 'a' };
		expect((await liste.GET({ url: new URL('http://localhost/api/inbox'), request: sans } as never)).status).toBe(401);
		expect((await fichier.GET({ params, request: sans } as never)).status).toBe(401);
		expect((await traite.POST({ params, request: sans } as never)).status).toBe(401);
		expect((await traite.GET({ params, request: sans } as never)).status).toBe(401);
	});

	it('GET /api/inbox/<id>/..%2Fdepot.json : 400', async () => {
		const { GET } = await import('../../../routes/api/inbox/[id]/[fichier]/+server');
		await expect(
			GET({ params: { id: '20261203-173000-abcdef', fichier: '../depot.json' }, request: new Request('http://localhost/x', { headers: { authorization: 'Bearer jeton' } }) } as never)
		).rejects.toMatchObject({ status: 400 });
	});
});

describe('envoi tus repris après une coupure', () => {
	it('12 Mo en 3 morceaux de 4 Mo, coupé après le 2e, repris : un seul fichier, mêmes octets', async () => {
		const octets = randomBytes(12 * 1024 * 1024);
		const empreinte = createHash('sha256').update(octets).digest('hex');
		const serveur = serveurTus().listen(0);
		await new Promise((r) => serveur.once('listening', r));
		const endpoint = `http://127.0.0.1:${(serveur.address() as AddressInfo).port}/api/depot/fichiers`;

		let url: string | null = null;
		await new Promise<void>((resolve, reject) => {
			const u = new tus.Upload(octets as never, {
				endpoint,
				chunkSize: 4 * 1024 * 1024,
				retryDelays: null,
				metadata: { filename: 'gros.bin' },
				onError: reject,
				onChunkComplete: (_t, accepte) => {
					if (accepte === 8 * 1024 * 1024) {
						url = u.url;
						void u.abort().then(() => resolve());
					}
				}
			});
			u.start();
		});
		expect(url).toBeTruthy();
		const tmp = join(process.env.CANON_INBOX_DIR!, '.tus');
		const avant = (await readdir(tmp)).filter((f) => !f.endsWith('.json'));
		expect(avant).toHaveLength(1);
		expect((await stat(join(tmp, avant[0]))).size).toBe(8 * 1024 * 1024);

		await new Promise<void>((resolve, reject) => {
			new tus.Upload(octets as never, {
				endpoint,
				uploadUrl: url,
				chunkSize: 4 * 1024 * 1024,
				retryDelays: null,
				metadata: { filename: 'gros.bin' },
				onError: reject,
				onSuccess: () => resolve()
			}).start();
		});
		serveur.close();

		const uploadId = url!.split('/').pop()!;
		const d = await creerDepot({ nom: 'Marie', note: '', fichiers: [{ uploadId, nomFichier: 'gros.bin', taille: octets.length, type: 'application/octet-stream' }] });
		expect(d.fichiers).toHaveLength(1);
		expect(d.fichiers[0].taille).toBe(octets.length);
		const hash = createHash('sha256');
		for await (const morceau of createReadStream(await cheminFichier(d.id, 'gros.bin'))) hash.update(morceau);
		expect(hash.digest('hex')).toBe(empreinte);
	});
});

describe('tus : pas d’hébergeur anonyme', () => {
	async function viaHook(chemin: string, method: string) {
		const { handle } = await import('../../../hooks.server');
		delete process.env.CANON_ACCESS_CODE;
		return handle({
			event: { url: new URL(`http://localhost${chemin}`), request: new Request(`http://localhost${chemin}`, { method }), cookies: { get: () => undefined }, locals: {} } as never,
			resolve: async () => new Response('ok')
		});
	}

	it('GET et DELETE sur /api/depot/fichiers/** : 405, quelle que soit l’écriture', async () => {
		for (const chemin of ['/api/depot/fichiers/abcdef0123456789', '/api/depot/fichiers', '/api/depot/Fichiers/abc', '/api/depot/%66ichiers/abc'])
			for (const m of ['GET', 'DELETE']) expect((await viaHook(chemin, m)).status, `${m} ${chemin}`).toBe(405);
		expect((await viaHook('/api/depot/fichiers/abcdef0123456789', 'HEAD')).status).not.toBe(405);
	});

	it('refuse un envoi qui laisserait moins de 500 Mo libres (413 et message français)', async () => {
		const { volume, PLACE_RESERVEE, MESSAGE_PLEIN } = await import('./tus');
		const spy = vi.spyOn(volume, 'libre').mockResolvedValue(PLACE_RESERVEE + 10 * 1024 * 1024);
		const creer = (taille: number) =>
			serveurTus().handleWeb(
				new Request('http://localhost/api/depot/fichiers', {
					method: 'POST',
					headers: { 'tus-resumable': '1.0.0', 'upload-length': String(taille), 'upload-metadata': `filename ${btoa('a.bin')}` }
				})
			);
		const trop = await creer(11 * 1024 * 1024);
		expect(trop.status).toBe(413);
		expect(await trop.text()).toBe(MESSAGE_PLEIN);
		expect((await creer(9 * 1024 * 1024)).status).toBe(201);
		spy.mockRestore();
	});
});

describe('tus : taille annoncée obligatoire', () => {
	it('un envoi sans taille (Upload-Defer-Length) est refusé : il échapperait au contrôle de place', async () => {
		const { volume, PLACE_RESERVEE } = await import('./tus');
		const spy = vi.spyOn(volume, 'libre').mockResolvedValue(PLACE_RESERVEE + 1024);
		const r = await serveurTus().handleWeb(
			new Request('http://localhost/api/depot/fichiers', { method: 'POST', headers: { 'tus-resumable': '1.0.0', 'upload-defer-length': '1' } })
		);
		expect(r.status).toBe(400);
		expect(r.headers.get('location')).toBeNull();
		spy.mockRestore();
	});

	it('un envoi dont la taille n’a jamais été fixée n’entre pas dans un dépôt', async () => {
		const dir = join(process.env.CANON_INBOX_DIR!, '.tus');
		await mkdir(dir, { recursive: true });
		const id = randomBytes(16).toString('hex');
		await writeFile(join(dir, id), Buffer.from('moitie'));
		await writeFile(join(dir, `${id}.json`), JSON.stringify({ id, offset: 6, sizeIsDeferred: true }));
		await expect(creerDepot({ nom: 'Marie', note: '', fichiers: [{ uploadId: id, nomFichier: 'a.bin', taille: 6, type: '' }] })).rejects.toMatchObject({ code: 'fichier_incomplet' });
	});
});

describe('dépôt idempotent', () => {
	it('même clé deux fois (avec fichiers déjà déplacés) : un seul dépôt, même id', async () => {
		const f = await faussementEnvoye(Buffer.from('photo'));
		const requete = { cle: 'cle-aleatoire-0001', nom: 'Marie', note: 'x', fichiers: [{ uploadId: f, nomFichier: 'a.jpg', taille: 5, type: '' }] };
		const a = await creerDepot(requete);
		const b = await creerDepot(requete);
		expect(b.id).toBe(a.id);
		expect(await listerDepots()).toHaveLength(1);
	});

	it('dépôt sans fichier, deux appels simultanés : un seul dépôt', async () => {
		const requete = { cle: 'cle-aleatoire-0002', nom: 'Marie', note: 'seulement une note', fichiers: [] };
		const [a, b] = await Promise.all([creerDepot(requete), creerDepot(requete)]);
		expect(b.id).toBe(a.id);
		expect(await listerDepots()).toHaveLength(1);
	});

	it('POST /api/depot : deux fois la même clé, deux 201 avec le même id ; une autre clé crée un autre dépôt', async () => {
		const { POST } = await import('../../../routes/api/depot/+server');
		const poster = async (cle: string) => {
			const r = await POST({ locals: { session: { role: 'lecteur' } }, request: new Request('http://localhost/api/depot', { method: 'POST', body: JSON.stringify({ cle, nom: 'Marie', note: 'bonjour' }) }) } as never);
			return { status: r.status, id: ((await r.json()) as { id: string }).id };
		};
		const un = await poster('cle-aleatoire-0003');
		const deux = await poster('cle-aleatoire-0003');
		expect([un.status, deux.status]).toEqual([201, 201]);
		expect(deux.id).toBe(un.id);
		expect(await listerDepots()).toHaveLength(1);
		expect((await poster('cle-aleatoire-0004')).id).not.toBe(un.id);
		expect(await listerDepots()).toHaveLength(2);
	});

	it('une clé mal formée est refusée', async () => {
		await expect(creerDepot({ cle: '../x', nom: 'A', note: 'x', fichiers: [] })).rejects.toThrow('cle_invalide');
	});
});
