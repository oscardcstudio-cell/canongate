import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from '../import/demo';
import { applyChange } from '../archive/changes';
import { changeLog, persons } from '../db/schema';
import { creerOutilsArchive } from './outils';
import { creerLimiteur, limiteAnnulation, limiteChat } from './limite';
import { cleIp } from './securite';
import { creerControleur } from './concurrence';
import { creerPlafond } from './plafond';
import { jetonGroupe } from './securite';
import type { QueryFn } from './moteur';
import { CORPS_MAX, lireCorps, traiterAnnulation, traiterChat } from './api';

let db: Db;
beforeEach(async () => {
	db = await createTestDb();
	await importDemo(db, canonData);
});
const faux = { CANON_CHAT_FAUX: '1', PATH: '/bin' } as NodeJS.ProcessEnv;
const S = 'secret-de-test';
const chat = (corps: unknown, plus: Partial<Parameters<typeof traiterChat>[0]> = {}) =>
	// plafond du jour neuf à chaque appel : le plafond global partagé (50/jour) fausserait les tests de volume
	traiterChat({ corps, ip: '1.1.1.1', db, deps: { env: faux }, plafond: creerPlafond(), ...plus });

describe('POST /api/chat', () => {
	it('message de plus de 4000 caractères → 400', async () => {
		expect((await chat({ message: 'a'.repeat(4001) })).status).toBe(400);
		expect((await chat({ message: '  ' })).status).toBe(400);
	});
	it('sans identifiants → 503', async () => {
		const r = await traiterChat({ corps: { message: 'salut' }, ip: '1', db, deps: { env: { PATH: '/bin' } as NodeJS.ProcessEnv } });
		expect(r.status).toBe(503);
		expect((await r.json()).message).toBe("Le chat n'est pas encore branché.");
	});
	it('31e message de la même adresse → 429 en français (IPv6 : par /64)', async () => {
		const limiteur = creerLimiteur();
		for (let i = 0; i < 30; i++) {
			const r = await chat({ message: 'salut' }, { ip: `2001:db8:1:2::${i + 1}`, limiteur });
			expect(r.status).toBe(200);
			await r.text();
		}
		const r = await chat({ message: 'salut' }, { ip: '2001:db8:1:2:ffff::9', limiteur });
		expect(r.status).toBe(429);
		expect((await r.json()).message).toBe('Beaucoup de messages en peu de temps, réessayez dans un moment.');
	});
	it('flux SSE : événements texte puis fin', async () => {
		const r = await chat({ message: 'salut' });
		expect(r.headers.get('content-type')).toContain('text/event-stream');
		const t = await r.text();
		expect(t).toMatch(/event: texte\ndata: \{"type":"texte","delta":/);
		expect(t).toMatch(/event: fin\ndata: \{"type":"fin","conversation":"/);
	});

	describe('concurrence', () => {
		const lent = (): QueryFn =>
			async function* () {
				await new Promise((r) => setTimeout(r, 300));
				yield { type: 'result', subtype: 'success', is_error: false, result: '', session_id: 's' };
			};
		const env = { CLAUDE_CODE_OAUTH_TOKEN: 'j', PATH: '/bin' } as NodeJS.ProcessEnv;
		it('une réponse en cours par adresse (429) et par conversation (429) ; au-delà de 3 en tout, 503', async () => {
			const controleur = creerControleur(3);
			const limiteur = creerLimiteur();
			const lancer = (ip: string, conversation?: string) => chat({ message: 'x', conversation }, { ip, controleur, limiteur, deps: { env, query: lent() } });
			const a = await lancer('1.1.1.1', 'c1');
			expect(a.status).toBe(200);
			expect((await lancer('1.1.1.1')).status).toBe(429);
			expect((await lancer('2.2.2.2', 'c1')).status).toBe(429);
			const b = await lancer('3.3.3.3');
			const c = await lancer('4.4.4.4');
			const d = await lancer('5.5.5.5');
			expect(d.status).toBe(503);
			expect((await d.json()).message).toBe('Le chat est très demandé, réessayez dans une minute.');
			await Promise.all([a.text(), b.text(), c.text()]);
			expect((await lancer('1.1.1.1', 'c1')).status).toBe(200); // libéré
		});
		it('signal déjà interrompu : aucun appel au moteur, place rendue', async () => {
			const controleur = creerControleur(3);
			let appels = 0;
			const query: QueryFn = async function* () {
				appels++;
			};
			const arret = new AbortController();
			arret.abort();
			const r = await chat({ message: 'x' }, { controleur, signal: arret.signal, deps: { env, query } });
			await r.text().catch(() => '');
			expect(appels).toBe(0);
			expect(controleur.actifs).toBe(0);
		});
		it('le client coupe en pleine réponse : le moteur reçoit l’arrêt, la place ne se libère qu’à sa fin', async () => {
			const controleur = creerControleur(3);
			let arretVu = false;
			let fini = false;
			const query: QueryFn = async function* ({ options }) {
				const sig = options!.abortController!.signal;
				await new Promise<void>((r) => (sig.aborted ? r() : sig.addEventListener('abort', () => r())));
				arretVu = true;
				await new Promise((r) => setTimeout(r, 200)); // le moteur met du temps à s'arrêter
				fini = true;
				yield { type: 'result', subtype: 'success', is_error: false, result: '', session_id: 's' };
			};
			const r = await chat({ message: 'x' }, { controleur, deps: { env, query } });
			await new Promise((r) => setTimeout(r, 50));
			await r.body!.cancel();
			await new Promise((r) => setTimeout(r, 50));
			expect(arretVu).toBe(true);
			expect(fini).toBe(false);
			expect(controleur.actifs).toBe(1); // toujours occupée
			await new Promise((r) => setTimeout(r, 400));
			expect(fini).toBe(true);
			expect(controleur.actifs).toBe(0);
		});
		it('arrêt après le délai maximal, avec un message', async () => {
			const attend: QueryFn = async function* ({ options }) {
				await new Promise((_, rej) => options!.abortController!.signal.addEventListener('abort', () => rej(new Error('abort'))));
				yield {};
			};
			const r = await chat({ message: 'x' }, { dureeMaxMs: 50, deps: { env, query: attend } });
			expect(await r.text()).toMatch(/event: erreur[\s\S]*trop de temps/);
		});
	});

	describe('dépôt joint', () => {
		const ID = '20261203-101010-abcdef';
		let racine: string;
		const avant = process.env.CANON_INBOX_DIR;
		const ecrire = async (statut: string, cle = 'cle-de-test-123') => {
			racine = await mkdtemp(join(tmpdir(), 'canon-apidepot-'));
			process.env.CANON_INBOX_DIR = racine;
			await mkdir(join(racine, ID), { recursive: true });
			await writeFile(join(racine, ID, 'depot.json'), JSON.stringify({ id: ID, nom: 'M', note: 'n', fichiers: [], recuLe: 'x', statut, cle }));
		};
		afterAll(() => {
			if (avant === undefined) delete process.env.CANON_INBOX_DIR;
			else process.env.CANON_INBOX_DIR = avant;
		});
		const vue = async (corps: Record<string, unknown>) => {
			let depotVu: string | undefined = 'jamais appelé';
			const query: QueryFn = async function* ({ options }) {
				depotVu = options!.mcpServers && 'depot' in options!.mcpServers ? 'joint' : undefined;
				yield { type: 'result', subtype: 'success', is_error: false, result: '', session_id: 's' };
			};
			const r = await chat({ message: 'x', ...corps }, { deps: { env: { CLAUDE_CODE_OAUTH_TOKEN: 'j', PATH: '/bin' } as NodeJS.ProcessEnv, query } });
			return { texte: await r.text(), depotVu };
		};
		it('bonne clé et dépôt nouveau → joint, sans note', async () => {
			await ecrire('nouveau');
			const v = await vue({ depotId: ID, depotCle: 'cle-de-test-123' });
			expect(v.depotVu).toBe('joint');
			expect(v.texte).not.toMatch(/event: note/);
			await rm(racine, { recursive: true, force: true });
		});
		it('sans clé, mauvaise clé, dépôt déjà traité ou id invalide → ignoré avec une note', async () => {
			await ecrire('nouveau');
			for (const corps of [{ depotId: ID }, { depotId: ID, depotCle: 'autre-cle-xxxx' }, { depotId: '../x', depotCle: 'cle-de-test-123' }]) {
				const v = await vue(corps);
				expect(v.depotVu).toBeUndefined();
				expect(v.texte).toMatch(/event: note\ndata: .*dépôt/);
			}
			await rm(racine, { recursive: true, force: true });
			await ecrire('traite');
			const v = await vue({ depotId: ID, depotCle: 'cle-de-test-123' });
			expect(v.depotVu).toBeUndefined();
			expect(v.texte).toMatch(/event: note/);
			await rm(racine, { recursive: true, force: true });
		});

		describe('plusieurs dépôts', () => {
			const ID2 = '20261203-111111-123456';
			const ID3 = '20261203-121212-aaaaaa';
			const ID4 = '20261203-131313-bbbbbb';
			let dossier: string;
			const ecrireTous = async (liste: { id: string; statut?: string; cle?: string; fichiers: string[] }[]) => {
				dossier = await mkdtemp(join(tmpdir(), 'canon-apidepots-'));
				process.env.CANON_INBOX_DIR = dossier;
				for (const d of liste) {
					await mkdir(join(dossier, d.id), { recursive: true });
					for (const f of d.fichiers) await writeFile(join(dossier, d.id, f), 'contenu ' + d.id);
					await writeFile(
						join(dossier, d.id, 'depot.json'),
						JSON.stringify({ id: d.id, nom: 'M', note: 'n', fichiers: d.fichiers.map((n) => ({ uploadId: 'u' + n, nomFichier: n, taille: 1, type: '' })), recuLe: 'x', statut: d.statut ?? 'nouveau', cle: d.cle ?? 'cle-' + d.id })
					);
				}
			};
			const lancer = async (corps: Record<string, unknown>) => {
				let serveur: any;
				const query: QueryFn = async function* ({ options }) {
					serveur = (options!.mcpServers as any)?.depot;
					yield { type: 'result', subtype: 'success', is_error: false, result: '', session_id: 's' };
				};
				const r = await chat({ message: 'x', ...corps }, { deps: { env: { CLAUDE_CODE_OAUTH_TOKEN: 'j', PATH: '/bin' } as NodeJS.ProcessEnv, query } });
				return { r, texte: await r.text(), serveur };
			};
			const lire = async (serveur: any, nom: string) => (await serveur.instance._registeredTools.lire_fichier.handler({ nom }, {})).content[0].text as string;

			it('deux dépôts valides : le serveur depot expose les fichiers des deux, noms en double préfixés par l’id court', async () => {
				await ecrireTous([
					{ id: ID, fichiers: ['lettre.txt', 'seul-a.txt'] },
					{ id: ID2, fichiers: ['lettre.txt'] }
				]);
				const v = await lancer({ depots: [{ id: ID, cle: 'cle-' + ID }, { id: ID2, cle: 'cle-' + ID2 }] });
				expect(v.texte).not.toMatch(/event: note/);
				expect(await lire(v.serveur, 'seul-a.txt')).toContain('contenu ' + ID);
				expect(await lire(v.serveur, 'abcdef/lettre.txt')).toContain('contenu ' + ID);
				expect(await lire(v.serveur, '123456/lettre.txt')).toContain('contenu ' + ID2);
				expect(await lire(v.serveur, 'lettre.txt')).toMatch(/ne figure pas/);
				await rm(dossier, { recursive: true, force: true });
			});
			it('un dépôt refusé = une note, les autres restent joints ; un id répété ne compte qu’une fois', async () => {
				await ecrireTous([
					{ id: ID, fichiers: ['a.txt'] },
					{ id: ID2, fichiers: ['b.txt'], statut: 'traite' },
					{ id: ID3, fichiers: ['c.txt'] }
				]);
				const v = await lancer({
					depots: [{ id: ID, cle: 'cle-' + ID }, { id: ID2, cle: 'cle-' + ID2 }, { id: ID3, cle: 'mauvaise-cle-xx' }]
				});
				expect((v.texte.match(/event: note/g) ?? []).length).toBe(2);
				expect(await lire(v.serveur, 'a.txt')).toContain('contenu ' + ID);
				expect(await lire(v.serveur, 'c.txt')).toMatch(/ne figure pas/);
				const dbl = await lancer({ depots: [{ id: ID, cle: 'cle-' + ID }, { id: ID, cle: 'cle-' + ID }] });
				expect(dbl.texte).not.toMatch(/event: note/);
				await rm(dossier, { recursive: true, force: true });
			});
			it('plus de 3 dépôts → 400 ; depotId/depotCle reste accepté', async () => {
				await ecrireTous([{ id: ID, fichiers: ['a.txt'] }]);
				const quatre = [ID, ID2, ID3, ID4].map((id) => ({ id, cle: 'cle-' + id }));
				expect((await chat({ message: 'x', depots: quatre })).status).toBe(400);
				expect((await chat({ message: 'x', depots: 'pas un tableau' })).status).toBe(400);
				const v = await lancer({ depotId: ID, depotCle: 'cle-' + ID });
				expect(await lire(v.serveur, 'a.txt')).toContain('contenu ' + ID);
				await rm(dossier, { recursive: true, force: true });
			});
		});
	});
});

describe('lireCorps', () => {
	const req = (corps: BodyInit, headers: Record<string, string> = {}) => new Request('http://x/', { method: 'POST', body: corps, headers });
	it('accepte un petit JSON, refuse > 16 Ko (annoncé ou lu) avec 413, JSON cassé → 400', async () => {
		expect(await lireCorps(req('{"a":1}'))).toEqual({ corps: { a: 1 } });
		const gros = JSON.stringify({ m: 'a'.repeat(CORPS_MAX) });
		const r1 = await lireCorps(req(gros));
		expect('reponse' in r1 && r1.reponse.status).toBe(413);
		const r2 = await lireCorps(req('{}', { 'content-length': String(CORPS_MAX + 1) }));
		expect('reponse' in r2 && r2.reponse.status).toBe(413);
		const r3 = await lireCorps(req('{pas du json'));
		expect('reponse' in r3 && r3.reponse.status).toBe(400);
	});
});

describe('POST /api/journal/annuler', () => {
	async function ajouter() {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', nom: 'Test', vivant: false, source: 'témoignage de Marie, 3 décembre 2026' });
		const logIds = o.modifications.map((m) => m.logId);
		return { logIds, jeton: jetonGroupe(logIds, S) };
	}
	const annuler = (corps: unknown, plus: Parameters<typeof traiterAnnulation>[2] = {}) => traiterAnnulation(corps, db, { secret: S, ip: '9.9.9.9', ...plus });

	it('annule un groupe signé, en ordre inverse, en une transaction', async () => {
		const g = await ajouter();
		expect(g.logIds.length).toBeGreaterThan(1);
		const r = await annuler({ ...g, nom: 'Marie' });
		expect(await r.json()).toEqual({ ok: true });
		expect(await db.select().from(persons).where(eq(persons.given, 'Zoé'))).toHaveLength(0);
	});
	it('sans secret configuré → 503', async () => {
		const g = await ajouter();
		const r = await traiterAnnulation(g, db, { secret: '' , ip: '1' });
		// secret vide = non configuré (l'environnement de test n'en porte pas non plus)
		expect(r.status).toBe(503);
	});
	it('jeton absent, faux, ou d’un autre groupe → 403, rien n’est annulé', async () => {
		const g = await ajouter();
		for (const jeton of [undefined, 'a'.repeat(64), jetonGroupe([g.logIds[0]!], S)]) expect((await annuler({ logIds: g.logIds, jeton })).status).toBe(403);
		expect(await db.select().from(persons).where(eq(persons.given, 'Zoé'))).toHaveLength(1);
	});
	it('une ligne qui n’est pas du chat (formulaire, import) ou qui est une annulation → refusée, tout intact', async () => {
		const { logId } = await applyChange(db, { table: 'persons', rowId: 'x-form', op: 'insert', values: { id: 'x-form', given: 'Forme', surname: 'Test', sex: 'M', living: false } }, 'Lea', 'form');
		const r = await (await annuler({ logIds: [logId], jeton: jetonGroupe([logId], S) })).json();
		expect(r).toMatchObject({ ok: false, raison: 'non_annulable' });
		expect(await db.select().from(persons).where(eq(persons.id, 'x-form'))).toHaveLength(1);

		const g = await ajouter();
		expect(await (await annuler({ ...g })).json()).toEqual({ ok: true });
		const [annulation] = await db.select().from(changeLog).where(eq(changeLog.undoOf, g.logIds[0]!));
		const r2 = await (await annuler({ logIds: [annulation!.id], jeton: jetonGroupe([annulation!.id], S) })).json();
		expect(r2).toMatchObject({ ok: false, raison: 'non_annulable' });
	});
	it('refuse de rendre « décédée » une personne actuellement vivante : « Seul Oscar peut faire cela. »', async () => {
		await applyChange(db, { table: 'persons', rowId: 'p-mort', op: 'insert', values: { id: 'p-mort', given: 'Mort', surname: 'Test', sex: 'M', living: false } }, 'Marie', 'chat');
		const { logId } = await applyChange(db, { table: 'persons', rowId: 'p-mort', op: 'update', values: { living: true } }, 'Marie', 'chat');
		const r = await (await annuler({ logIds: [logId], jeton: jetonGroupe([logId], S) })).json();
		expect(r).toEqual({ ok: false, raison: 'reserve', message: 'Seul Oscar peut faire cela.' });
		const [p] = await db.select().from(persons).where(eq(persons.id, 'p-mort'));
		expect(p!.living).toBe(true);
	});
	it('premier échec : tout est remis comme avant (déjà annulé, ou ligne inconnue au milieu)', async () => {
		const g = await ajouter();
		expect(await (await annuler({ ...g })).json()).toEqual({ ok: true });
		expect(await (await annuler({ ...g, nom: 'Léa' })).json()).toEqual({ ok: false, raison: 'already_undone' });

		const h = await ajouter();
		const ids = [...h.logIds, 999999];
		const r = await (await annuler({ logIds: ids, jeton: jetonGroupe(ids, S) })).json();
		expect(r.ok).toBe(false);
		expect((await db.select().from(persons).where(eq(persons.given, 'Zoé'))).length).toBe(1);
	});
	it('compteur d’annulations à part : 60 par heure, distinct des 30 messages du chat', async () => {
		const g = await ajouter();
		const ip = '8.8.4.4';
		const avantChat = limiteChat.essayer(cleIp('7.7.7.7'));
		expect(avantChat).toBe(true);
		for (let i = 0; i < 60; i++) expect((await traiterAnnulation({ ...g, jeton: 'x' }, db, { secret: S, ip })).status).toBe(403);
		expect((await traiterAnnulation({ ...g, jeton: 'x' }, db, { secret: S, ip })).status).toBe(429);
		// le chat de la même adresse n'a pas été entamé
		for (let i = 0; i < 30; i++) expect(limiteChat.essayer(cleIp(ip))).toBe(true);
		expect(limiteChat.essayer(cleIp(ip))).toBe(false);
		expect(limiteAnnulation).not.toBe(limiteChat);
	});
	it('même limiteur par adresse : un appel compte pour un', async () => {
		const g = await ajouter();
		const limiteur = creerLimiteur({ max: 2 });
		expect((await annuler({ ...g, jeton: 'x' }, { limiteur })).status).toBe(403);
		expect((await annuler({ ...g, jeton: 'x' }, { limiteur })).status).toBe(403);
		expect((await annuler({ ...g }, { limiteur })).status).toBe(429);
	});
	it('corps invalide → 400', async () => {
		expect((await annuler({ logIds: [] })).status).toBe(400);
		expect((await annuler({ logIds: ['a'] })).status).toBe(400);
	});
});

describe('plafond, appareil et battement', () => {
	const A1 = 'a'.repeat(32);
	const A2 = 'b'.repeat(32);
	it('plafond du jour : 503 en français, et CANON_CHAT_OFF=1 : « en pause »', async () => {
		const plafond = creerPlafond();
		plafond.ajouterCout(5);
		const r = await chat({ message: 'x' }, { plafond, ip: '10.0.0.1' });
		expect(r.status).toBe(503);
		expect((await r.json()).message).toBe("Le chat a beaucoup servi aujourd'hui, il reprend demain.");
		const off = await chat({ message: 'x' }, { ip: '10.0.0.2', deps: { env: { ...faux, CANON_CHAT_OFF: '1' } as NodeJS.ProcessEnv } });
		expect(off.status).toBe(503);
		expect((await off.json()).message).toBe('Le chat est en pause.');
	});
	it('une réponse compte pour le plafond de réponses', async () => {
		const plafond = creerPlafond();
		const env = { ...faux, CANON_CHAT_MAX_JOUR: '2' } as NodeJS.ProcessEnv;
		for (let i = 0; i < 2; i++) await (await chat({ message: 'salut' }, { plafond, ip: '10.0.1.1', appareil: A1, limiteur: creerLimiteur(), deps: { env } })).text();
		expect((await chat({ message: 'salut' }, { plafond, ip: '10.0.1.1', appareil: A1, deps: { env } })).status).toBe(503);
	});
	it('le coût du SDK s’ajoute au plafond', async () => {
		const plafond = creerPlafond();
		const query: QueryFn = async function* () {
			yield { type: 'result', subtype: 'success', is_error: false, result: '', total_cost_usd: 5.5, session_id: 's' };
		};
		const env = { CLAUDE_CODE_OAUTH_TOKEN: 'j', PATH: '/bin' } as NodeJS.ProcessEnv;
		await (await chat({ message: 'x' }, { plafond, ip: '10.0.2.1', deps: { env, query } })).text();
		expect(plafond.etat.usd).toBe(5.5);
		expect((await chat({ message: 'x' }, { plafond, ip: '10.0.2.1', deps: { env, query } })).status).toBe(503);
	});
	it('la limite se compte par appareil : deux appareils derrière la même adresse ne se gênent pas', async () => {
		const limiteur = creerLimiteur({ max: 2 });
		const limiteurIp = creerLimiteur({ max: 100 });
		const go = (appareil: string) => chat({ message: 'salut' }, { ip: '10.0.3.1', appareil, limiteur, limiteurIp });
		for (let i = 0; i < 2; i++) await (await go(A1)).text();
		expect((await go(A1)).status).toBe(429);
		const r = await go(A2);
		expect(r.status).toBe(200);
		await r.text();
	});
	it('un appareil qui insiste au-delà de sa limite n’use pas le plafond de l’adresse', async () => {
		const limiteur = creerLimiteur({ max: 1 });
		const limiteurIp = creerLimiteur({ max: 3 });
		const go = (appareil: string) => chat({ message: 'salut' }, { ip: '10.0.3.9', appareil, limiteur, limiteurIp });
		await (await go(A1)).text();
		for (let i = 0; i < 5; i++) expect((await go(A1)).status).toBe(429);
		const r = await go(A2);
		expect(r.status).toBe(200);
		await r.text();
	});
	it('pareil pour les annulations : les refus d’un appareil n’usent pas le plafond de l’adresse', async () => {
		const limiteur = creerLimiteur({ max: 1 });
		const limiteurIp = creerLimiteur({ max: 2 });
		const g = { logIds: [1], jeton: 'x' };
		const go = (appareil: string) => traiterAnnulation(g, db, { secret: S, ip: '10.0.6.9', appareil, limiteur, limiteurIp });
		expect((await go(A1)).status).toBe(403);
		for (let i = 0; i < 5; i++) expect((await go(A1)).status).toBe(429);
		expect((await go(A2)).status).toBe(403);
	});
	it('plafond large par adresse : 100 par heure, tous appareils confondus', async () => {
		const limiteurIp = creerLimiteur({ max: 2 });
		const go = (appareil: string) => chat({ message: 'salut' }, { ip: '10.0.4.1', appareil, limiteurIp, limiteur: creerLimiteur() });
		await (await go(A1)).text();
		await (await go(A2)).text();
		expect((await go('c'.repeat(32))).status).toBe(429);
	});
	it('une réponse à la fois par appareil, même depuis des adresses différentes', async () => {
		const controleur = creerControleur(6, 3);
		const lent: QueryFn = async function* () {
			await new Promise((r) => setTimeout(r, 200));
			yield { type: 'result', subtype: 'success', is_error: false, result: '', session_id: 's' };
		};
		const env = { CLAUDE_CODE_OAUTH_TOKEN: 'j', PATH: '/bin' } as NodeJS.ProcessEnv;
		const go = (ip: string, appareil: string) => chat({ message: 'x' }, { ip, appareil, controleur, limiteur: creerLimiteur(), deps: { env, query: lent } });
		const a = await go('10.0.5.1', A1);
		expect((await go('10.0.5.2', A1)).status).toBe(429);
		const b = await go('10.0.5.3', A2);
		expect(b.status).toBe(200);
		await Promise.all([a.text(), b.text()]);
	});
	it('annulations : 60 par heure et par appareil', async () => {
		const limiteur = creerLimiteur({ max: 2 });
		const g = { logIds: [1], jeton: 'x' };
		const go = (appareil: string) => traiterAnnulation(g, db, { secret: S, ip: '10.0.6.1', appareil, limiteur, limiteurIp: creerLimiteur() });
		expect((await go(A1)).status).toBe(403);
		expect((await go(A1)).status).toBe(403);
		expect((await go(A1)).status).toBe(429);
		expect((await go(A2)).status).toBe(403);
	});
	it('commentaire SSE « : ping » pendant une longue attente', async () => {
		const lent: QueryFn = async function* () {
			await new Promise((r) => setTimeout(r, 120));
			yield { type: 'result', subtype: 'success', is_error: false, result: '', session_id: 's' };
		};
		const env = { CLAUDE_CODE_OAUTH_TOKEN: 'j', PATH: '/bin' } as NodeJS.ProcessEnv;
		const r = await chat({ message: 'x' }, { ip: '10.0.7.1', pingMs: 30, limiteur: creerLimiteur(), deps: { env, query: lent } });
		expect(await r.text()).toContain(': ping\n\n');
	});
	it('annulation bloquée par une clé étrangère : « D’autres changements en dépendent. »', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_lieu({ nom: 'Lieu-test', type: 'ville', source: 'témoignage de Marie' } as never);
		const lieu = o.modifications.find((m) => m.table === 'places')!;
		// Une résidence « du formulaire » s'appuie sur le lieu : l'annuler casse la clé étrangère.
		await applyChange(db, { table: 'residences', rowId: 'res-fk', op: 'insert', values: { id: 'res-fk', personId: 'andre', placeId: lieu.rowId, from: null, to: null, status: 'fait' } }, 'Lea', 'form');
		const ids = o.modifications.filter((m) => m.groupe === lieu.groupe).map((m) => m.logId);
		const r = await (await traiterAnnulation({ logIds: ids, jeton: jetonGroupe(ids, S) }, db, { secret: S, ip: '10.0.8.1', limiteur: creerLimiteur(), limiteurIp: creerLimiteur() })).json();
		expect(r).toEqual({ ok: false, raison: 'dependances', message: "D'autres changements en dépendent." });
	});
});
