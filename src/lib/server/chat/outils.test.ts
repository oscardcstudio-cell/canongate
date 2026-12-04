import { afterAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from '../import/demo';
import { changeLog, eventPersons, events, factSources, filiations, persons, places, residences, sources } from '../db/schema';
import { undoChange } from '../archive/changes';
import { creerOutilsArchive } from './outils';

vi.mock('../archive/changes', async (orig) => {
	const m = await orig<typeof import('../archive/changes')>();
	return {
		...m,
		applyChange: (...a: Parameters<typeof m.applyChange>) => {
			const g = globalThis as unknown as { __echecA?: number; __n?: number };
			if (g.__echecA !== undefined && ++g.__n! >= g.__echecA) throw new Error('boom secret');
			return m.applyChange(...a);
		}
	};
});

let db: Db;
beforeEach(async () => {
	db = await createTestDb();
	await importDemo(db, canonData);
});

const texte = (r: { content: { type: string; text?: string }[] }) => r.content.map((c) => c.text ?? '').join('\n');
const compte = async () => ({
	persons: (await db.select().from(persons)).length,
	places: (await db.select().from(places)).length,
	events: (await db.select().from(events)).length,
	sources: (await db.select().from(sources)).length,
	log: (await db.select().from(changeLog)).length
});

describe('outils du chat', () => {
	it('expose le serveur « archive » et tous les gestionnaires', () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		expect(o.serveur.name).toBe('archive');
		expect(Object.keys(o.gestionnaires).sort()).toEqual(
			['ajouter_evenement', 'ajouter_lieu', 'ajouter_personne', 'ajouter_residence', 'chercher_personnes', 'lire_depot', 'lire_lieu', 'lire_personne', 'lister_lieux', 'modifier_personne'].sort()
		);
	});

	it('ajouter_personne crée la personne, sa source et une ligne de journal origine chat', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const r = await o.gestionnaires.ajouter_personne({
			prenom: 'Marie',
			nom: 'Dupont',
			sexe: 'F',
			vivant: false,
			naissance: 'vers 1920',
			parents: ['andre'],
			source: 'témoignage de Marie, 3 décembre 2026'
		});
		expect(r.isError).toBeFalsy();
		const [p] = await db.select().from(persons).where(eq(persons.surname, 'Dupont'));
		expect(p.id).toMatch(/^p-[a-z0-9]{10}$/);
		expect(p.surname).toBe('Dupont');
		const fil = await db.select().from(filiations).where(eq(filiations.childId, p.id));
		expect(fil.map((f) => f.parentId)).toEqual(['andre']);
		const [src] = await db.select().from(sources).where(eq(sources.label, 'témoignage de Marie, 3 décembre 2026'));
		expect(src.kind).toBe('temoignage');
		const links = await db.select().from(factSources).where(eq(factSources.sourceId, src.id));
		expect(links.map((l) => l.factTable).sort()).toEqual(['events', 'filiations', 'persons']);
		const [ev] = await db.select().from(events).where(eq(events.id, `naissance-${p.id}`));
		expect(ev.date).toEqual({ kind: 'about', from: '1920' });
		const ep = await db.select().from(eventPersons).where(eq(eventPersons.eventId, ev.id));
		expect(ep[0].role).toBe('sujet');
		const logs = await db.select().from(changeLog).where(eq(changeLog.tableName, 'persons'));
		const mine = logs.find((l) => l.rowId === p.id)!;
		expect(mine.origin).toBe('chat');
		expect(mine.author).toBe('Marie');
		const m = o.modifications.find((x) => x.table === 'persons')!;
		expect(m.logId).toBe(mine.id);
		expect(m.resume).toBe('Ajouté : Marie Dupont (née vers 1920)');
	});

	it('document : source de type document', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Paul' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Léon', vivant: false, source: 'document acte-1850.pdf' });
		const [src] = await db.select().from(sources).where(eq(sources.label, 'document acte-1850.pdf'));
		expect(src.kind).toBe('document');
	});

	it('refuse sans source', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Paul' });
		const avant = await compte();
		const r = await o.gestionnaires.ajouter_personne({ prenom: 'Léon', vivant: false, source: '  ' });
		expect(r.isError).toBe(true);
		expect(texte(r)).toMatch(/source/i);
		expect(await compte()).toEqual(avant);
	});

	it('modifier_personne sur id inconnu : erreur lisible, rien écrit', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const avant = await compte();
		const r = await o.gestionnaires.modifier_personne({ id: 'personne-fantome', champs: { notes: 'x' }, source: 'témoignage de Marie' });
		expect(r.isError).toBe(true);
		expect(texte(r)).toMatch(/personne-fantome/);
		expect(await compte()).toEqual(avant);
		expect(o.modifications).toEqual([]);
	});

	it('modifier_personne met à jour et se laisse annuler', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const [avant] = await db.select().from(persons).where(eq(persons.id, 'andre'));
		const r = await o.gestionnaires.modifier_personne({ id: 'andre', champs: { notes: 'Nouvelle note' }, source: 'témoignage de Marie' });
		expect(r.isError).toBeFalsy();
		const [apres] = await db.select().from(persons).where(eq(persons.id, 'andre'));
		expect(apres.notes).toBe('Nouvelle note');
		expect(o.modifications[0].resume).toMatch(/^Modifié : /);
		const principal = o.modifications.find((m) => m.table === 'persons')!;
		await undoChange(db, principal.logId, 'Marie');
		const [retour] = await db.select().from(persons).where(eq(persons.id, 'andre'));
		expect(retour).toEqual(avant);
	});

	it('dates : « vers 1750 » acceptée, « n\'importe quoi » refusée', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const ok = await o.gestionnaires.ajouter_personne({ prenom: 'Jean', nom: 'Test', vivant: false, naissance: 'vers 1750', source: 'témoignage de Marie' });
		expect(ok.isError).toBeFalsy();
		const avant = await compte();
		const ko = await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', vivant: false, naissance: "n'importe quoi", source: 'témoignage de Marie' });
		expect(ko.isError).toBe(true);
		expect(texte(ko)).toMatch(/date/i);
		expect(await compte()).toEqual(avant);
	});

	it('parent inconnu : erreur, rien écrit', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const avant = await compte();
		const r = await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', vivant: false, parents: ['inconnu-x'], source: 'témoignage de Marie' });
		expect(r.isError).toBe(true);
		expect(await compte()).toEqual(avant);
	});

	it('lieu, résidence, événement : tout est journalisé et annulable à l\'identique', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const avant = await compte();
		const snap = {
			persons: await db.select().from(persons),
			places: await db.select().from(places),
			events: await db.select().from(events),
			residences: await db.select().from(residences),
			fil: await db.select().from(filiations),
			fs: await db.select().from(factSources)
		};
		const lieu = await o.gestionnaires.ajouter_lieu({ nom: 'Saint-Omer', lat: 50.75, lng: 2.25, type: 'ville' });
		expect(lieu.isError).toBeFalsy();
		const lieuId = o.modifications.find((m) => m.table === 'places')!.rowId;
		await o.gestionnaires.ajouter_personne({ prenom: 'Marie', nom: 'Dupont', vivant: false, naissance: '1920-05-03', deces: 'avant 1990', parents: ['andre'], source: 'témoignage de Marie' });
		const pid = o.modifications.find((m) => m.table === 'persons')!.rowId;
		const res = await o.gestionnaires.ajouter_residence({ personne: pid, lieu: lieuId, de: '1920', a: 'vers 1950', statut: 'temoignage', source: 'témoignage de Marie' });
		expect(res.isError).toBeFalsy();
		const ev = await o.gestionnaires.ajouter_evenement({ type: 'evenement', titre: 'Départ pour Saint-Omer', date: 'vers 1950', lieu: lieuId, personnes: [pid], statut: 'temoignage', source: 'document lettre.pdf' });
		expect(ev.isError).toBeFalsy();
		for (const m of o.modifications) {
			expect(m.logId).toBeGreaterThan(0);
			expect(m.resume.length).toBeGreaterThan(3);
		}
		for (const m of [...o.modifications].reverse()) expect((await undoChange(db, m.logId, 'Marie')).ok).toBe(true);
		expect(await db.select().from(persons)).toEqual(snap.persons);
		expect(await db.select().from(places)).toEqual(snap.places);
		expect(await db.select().from(events)).toEqual(snap.events);
		expect(await db.select().from(residences)).toEqual(snap.residences);
		expect(await db.select().from(filiations)).toEqual(snap.fil);
		const apres = await compte();
		expect(apres.persons).toBe(avant.persons);
		expect(apres.sources).toBe(avant.sources);
		expect(await db.select().from(factSources)).toHaveLength(snap.fs.length);
	});

	it('refuse tout identifiant hors [a-z0-9_-]', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const mauvais = 'x" onmouseover="a';
		const avant = await compte();
		const r = [
			await o.gestionnaires.lire_personne({ id: mauvais }),
			await o.gestionnaires.lire_lieu({ id: mauvais }),
			await o.gestionnaires.modifier_personne({ id: mauvais, champs: { notes: 'x' }, source: 'témoignage de Marie' }),
			await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', vivant: false, parents: [mauvais], source: 'témoignage de Marie' }),
			await o.gestionnaires.ajouter_residence({ personne: mauvais, lieu: 'andre', statut: 'temoignage', source: 'témoignage de Marie' }),
			await o.gestionnaires.ajouter_evenement({ type: 'evenement', titre: 'X', lieu: mauvais, personnes: ['andre'], statut: 'temoignage', source: 'témoignage de Marie' }),
			await o.gestionnaires.ajouter_evenement({ type: 'evenement', titre: 'X', personnes: [mauvais], statut: 'temoignage', source: 'témoignage de Marie' })
		];
		for (const x of r) {
			expect(x.isError).toBe(true);
			expect(texte(x)).toMatch(/identifiant/i);
		}
		expect(await compte()).toEqual(avant);
	});

	it('les identifiants générés sont sûrs même pour un nom piégé', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Zoé" onmouseover="a', nom: 'Éléonore <b>', vivant: false, source: 'témoignage de Marie' });
		await o.gestionnaires.ajouter_lieu({ nom: '"><script>', type: 'ville' });
		for (const m of o.modifications.filter((x) => ['persons', 'places'].includes(x.table))) expect(m.rowId).toMatch(/^[a-z0-9_-]+$/);
	});

	it('id de personne opaque, aucun nom de vivant ne sort des outils ni des résumés', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const r = await o.gestionnaires.ajouter_personne({ prenom: 'Marie', nom: 'Dupont', vivant: true, naissance: '1980', parents: ['andre'], source: 'témoignage de Marie' });
		const pid = o.modifications.find((m) => m.table === 'persons')!.rowId;
		expect(pid).not.toMatch(/dupont|marie/);
		await o.gestionnaires.ajouter_residence({ personne: pid, lieu: (await db.select().from(places))[0].id, source: 'témoignage de Marie' });
		await o.gestionnaires.modifier_personne({ id: pid, champs: { notes: 'x' }, source: 'témoignage de Marie' });
		const sortie = [
			texte(r),
			...o.modifications.map((m) => m.resume),
			texte(await o.gestionnaires.lire_personne({ id: pid })),
			texte(await o.gestionnaires.chercher_personnes({ q: 'Dupont' })),
			texte(await o.gestionnaires.chercher_personnes({ q: 'Marie' }))
		].join('\n');
		expect(sortie).toContain('Marie');
		expect(sortie).not.toMatch(/dupont/i);
		expect(o.modifications.every((m) => typeof m.groupe === 'number')).toBe(true);
	});

	it('le chat ne passe jamais un vivant à décédé, mais peut faire l\'inverse', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Paul', vivant: true, source: 'témoignage de Marie' });
		const pid = o.modifications.find((m) => m.table === 'persons')!.rowId;
		const avant = await compte();
		const r = await o.gestionnaires.modifier_personne({ id: pid, champs: { vivant: false }, source: 'témoignage de Marie' });
		expect(r.isError).toBe(true);
		expect(texte(r)).toBe('Seul Oscar peut marquer une personne comme décédée.');
		expect(await compte()).toEqual(avant);
		const ok = await o.gestionnaires.modifier_personne({ id: 'andre', champs: { vivant: true }, source: 'témoignage de Marie' });
		expect(ok.isError).toBeFalsy();
	});

	it('doublons dédupliqués, un groupe par appel', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const r = await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', vivant: false, parents: ['andre', 'andre'], source: 'témoignage de Marie' });
		expect(r.isError).toBeFalsy();
		await o.gestionnaires.ajouter_lieu({ nom: 'Arras' });
		expect(await db.select().from(filiations).where(eq(filiations.parentId, 'andre'))).toHaveLength(
			(canonData.persons.filter((p) => p.parents.includes('andre')).length) + 1
		);
		const groupes = new Set(o.modifications.map((m) => m.groupe));
		expect(groupes.size).toBe(2);
	});

	it('échec en cours d\'appel : rien d\'écrit, rien dans modifications, message générique', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const avant = await compte();
		const g = globalThis as unknown as { __echecA?: number; __n?: number };
		g.__echecA = 4;
		g.__n = 0;
		try {
			const r = await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', vivant: false, naissance: '1900', parents: ['andre'], source: 'témoignage de Marie' });
			expect(r.isError).toBe(true);
			expect(texte(r)).toBe("L'écriture a échoué, rien n'a été modifié.");
			expect(texte(r)).not.toMatch(/boom/);
		} finally {
			g.__echecA = undefined;
		}
		expect(await compte()).toEqual(avant);
		expect(o.modifications).toEqual([]);
	});

	it('PGlite : transaction imbriquée = savepoint, le tout est annulé ensemble', async () => {
		const { applyChange } = await import('../archive/changes');
		const avant = await compte();
		await expect(
			db.transaction(async (tx) => {
				await applyChange(tx as unknown as Db, { table: 'places', rowId: 'zz', op: 'insert', values: { id: 'zz', name: 'Zz' } }, 'a', 'chat');
				throw new Error('stop');
			})
		).rejects.toThrow('stop');
		expect(await compte()).toEqual(avant);
	});

	it('longueurs bornées', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const avant = await compte();
		const r = await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', nom: 'x'.repeat(301), vivant: false, source: 'témoignage de Marie' });
		expect(r.isError).toBe(true);
		expect(texte(r)).toMatch(/trop long/i);
		const r2 = await o.gestionnaires.modifier_personne({ id: 'andre', champs: { notes: 'x'.repeat(1001) }, source: 'témoignage de Marie' });
		expect(r2.isError).toBe(true);
		const r3 = await o.gestionnaires.modifier_personne({ id: 'andre', champs: { notes: 'ok' }, source: '' });
		expect(r3.isError).toBe(true);
		expect(await compte()).toEqual(avant);
	});

	it('événement avec un vivant : ni id, ni résumé, ni résultat, ni fiche du défunt ne livrent le nom', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Marie', nom: 'Dupont', vivant: true, source: 'témoignage de Marie' });
		const vivant = o.modifications.find((m) => m.table === 'persons')!.rowId;
		const r = await o.gestionnaires.ajouter_evenement({ type: 'evenement', titre: 'Mariage de Marie Dupont et André', date: '2001', personnes: [vivant, 'andre'], statut: 'temoignage', source: 'témoignage de Marie' });
		expect(r.isError).toBeFalsy();
		const ev = o.modifications.find((m) => m.table === 'events')!;
		expect(ev.rowId).toMatch(/^e-[a-z0-9]{10}$/);
		const sortie = [texte(r), ...o.modifications.map((m) => m.resume + m.rowId), texte(await o.gestionnaires.lire_personne({ id: 'andre' }))].join(String.fromCharCode(10));
		expect(sortie).not.toMatch(/dupont/i);
		const l = await o.gestionnaires.ajouter_lieu({ nom: 'Lieu Dupont' });
		expect(o.modifications.find((m) => m.table === 'places')!.rowId).toMatch(/^l-[a-z0-9]{10}$/);
		expect(l.isError).toBeFalsy();
	});

	it('groupes uniques entre instances ; plafonds de tableaux et de dates', async () => {
		const a = creerOutilsArchive(db, { auteur: 'A' });
		const b = creerOutilsArchive(db, { auteur: 'B' });
		await a.gestionnaires.ajouter_lieu({ nom: 'X' });
		await b.gestionnaires.ajouter_lieu({ nom: 'Y' });
		expect(a.modifications[0].groupe).not.toBe(b.modifications[0].groupe);
		const avant = await compte();
		const trop = Array.from({ length: 21 }, (_, i) => `p-${i}`);
		expect((await a.gestionnaires.ajouter_personne({ prenom: 'Z', vivant: false, parents: trop, source: 's' })).isError).toBe(true);
		expect((await a.gestionnaires.ajouter_evenement({ type: 'evenement', titre: 'T', personnes: trop, source: 's' })).isError).toBe(true);
		expect((await a.gestionnaires.ajouter_personne({ prenom: 'Z', vivant: false, naissance: 'vers ' + '1'.repeat(61), source: 's' })).isError).toBe(true);
		expect((await compte()).persons).toBe(avant.persons);
	});

	it('lire_personne d\'un vivant ne renvoie que le prénom', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Claire', nom: 'Secrète', vivant: true, naissance: '1980-02-02', note: 'habite Lyon', source: 'témoignage de Marie' });
		const pid = o.modifications.find((m) => m.table === 'persons')!.rowId;
		const r = await o.gestionnaires.lire_personne({ id: pid });
		const t = texte(r);
		expect(t).toContain('Claire');
		expect(t).not.toMatch(/Secrète|1980|Lyon/);
		const s = texte(await o.gestionnaires.chercher_personnes({ q: 'Claire' }));
		expect(s).toContain('Claire');
		expect(s).not.toMatch(/Secrète/);
	});

	it('lire_personne d\'un défunt, chercher, lire_lieu, lister_lieux', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		expect(texte(await o.gestionnaires.lire_personne({ id: 'andre' }))).toMatch(/André/);
		expect((await o.gestionnaires.lire_personne({ id: 'nope' })).isError).toBe(true);
		expect(texte(await o.gestionnaires.chercher_personnes({ q: 'andre' }))).toContain('andre');
		const lieux = texte(await o.gestionnaires.lister_lieux({}));
		const [pl] = await db.select().from(places);
		expect(lieux).toContain(pl.id);
		expect(texte(await o.gestionnaires.lire_lieu({ id: pl.id }))).toContain(pl.name);
		expect((await o.gestionnaires.lire_lieu({ id: 'nope' })).isError).toBe(true);
	});
});

describe('lire_depot', () => {
	let dir: string;
	const ancien = process.env.CANON_INBOX_DIR;
	afterAll(async () => {
		if (ancien === undefined) delete process.env.CANON_INBOX_DIR;
		else process.env.CANON_INBOX_DIR = ancien;
		if (dir) await rm(dir, { recursive: true, force: true });
	});

	it('liste les fichiers du dépôt joint avec leur chemin absolu', async () => {
		dir = await mkdtemp(join(tmpdir(), 'canon-inbox-'));
		process.env.CANON_INBOX_DIR = dir;
		const id = '20261203-101010-abcdef';
		await mkdir(join(dir, id), { recursive: true });
		await writeFile(
			join(dir, id, 'depot.json'),
			JSON.stringify({ id, nom: 'Sarah', note: 'lettre ancienne', fichiers: [{ uploadId: 'u1', nomFichier: 'lettre.pdf', taille: 10, type: 'application/pdf' }], recuLe: 'x', statut: 'nouveau' })
		);
		const o = creerOutilsArchive(db, { auteur: 'Marie', depotIds: [id] });
		const t = texte(await o.gestionnaires.lire_depot({}));
		expect(t).toContain('lettre.pdf');
		expect(t).toContain('lire_fichier');
		expect(t).not.toContain(dir);
		expect(t).not.toMatch(/Read/);
		const sans = creerOutilsArchive(db, { auteur: 'Marie' });
		expect((await sans.gestionnaires.lire_depot({})).isError).toBe(true);
	});
});

describe('lire_depot, plusieurs dépôts', () => {
	it('liste chaque dépôt ; les noms en double portent l’id court du dépôt', async () => {
		const dir = await mkdtemp(join(tmpdir(), 'canon-inbox2-'));
		const ancien = process.env.CANON_INBOX_DIR;
		process.env.CANON_INBOX_DIR = dir;
		const ids = ['20261203-101010-abcdef', '20261203-111111-123456'];
		for (const [i, id] of ids.entries()) {
			await mkdir(join(dir, id), { recursive: true });
			const fichiers = [{ uploadId: 'u1', nomFichier: 'lettre.pdf', taille: 10, type: 'application/pdf' }, ...(i === 0 ? [{ uploadId: 'u2', nomFichier: 'seule.png', taille: 3, type: 'image/png' }] : [])];
			await writeFile(join(dir, id, 'depot.json'), JSON.stringify({ id, nom: i ? 'Léa' : 'Sarah', note: 'n', fichiers, recuLe: 'x', statut: 'nouveau' }));
		}
		const o = creerOutilsArchive(db, { auteur: 'Marie', depotIds: ids });
		const t = texte(await o.gestionnaires.lire_depot({}));
		expect(t).toContain('abcdef/lettre.pdf');
		expect(t).toContain('123456/lettre.pdf');
		expect(t).toContain('- seule.png');
		expect(t).toContain('Sarah');
		expect(t).toContain('Léa');
		if (ancien === undefined) delete process.env.CANON_INBOX_DIR;
		else process.env.CANON_INBOX_DIR = ancien;
		await rm(dir, { recursive: true, force: true });
	});
});

describe('avant / après des modifications', () => {
	it('modifier_personne : anciennes et nouvelles valeurs des seuls champs changés, ≤ 200 caractères', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const [p] = await db.select().from(persons).where(eq(persons.id, 'andre'));
		await o.gestionnaires.modifier_personne({ id: 'andre', champs: { notes: 'x'.repeat(500), prenom: p.given }, source: 'témoignage de Marie' });
		const m = o.modifications.find((x) => x.table === 'persons')!;
		expect(Object.keys(m.apres!)).toEqual(['notes']);
		expect(m.avant!.notes.length).toBeLessThanOrEqual(200);
		expect(m.apres!.notes.length).toBe(200);
		expect(m.apres!.notes.endsWith('…')).toBe(true);
	});
	it('ajouter_personne : pas d’avant, un après qui résume les champs écrits', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', nom: 'Test', vivant: false, naissance: '1920', source: 'témoignage de Marie' });
		const m = o.modifications.find((x) => x.table === 'persons')!;
		expect(m.avant).toBeUndefined();
		expect(m.apres).toMatchObject({ prenom: 'Zoé', nom: 'Test', vivant: 'non', naissance: '1920' });
		expect(o.modifications.filter((x) => x !== m).every((x) => x.apres === undefined)).toBe(true);
	});
	it('un vivant : prénom seul, ni nom de famille, ni dates, ni notes — avant comme après', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Paul', nom: 'Secretnom', vivant: true, naissance: '1980', note: 'né à Lyon, Secretnom', source: 'témoignage de Marie' });
		const ajout = o.modifications.find((x) => x.table === 'persons')!;
		expect(ajout.apres).toEqual({ prenom: 'Paul', vivant: 'oui' });
		const id = ajout.rowId;
		await o.gestionnaires.modifier_personne({ id, champs: { prenom: 'Pauline', nom: 'Autrenom', notes: 'Secretnom' }, source: 'témoignage de Marie' });
		const maj = o.modifications.filter((x) => x.table === 'persons').at(-1)!;
		expect(maj.avant).toEqual({ prenom: 'Paul' });
		expect(maj.apres).toEqual({ prenom: 'Pauline' });
		expect(JSON.stringify(o.modifications.map((x) => [x.avant, x.apres]))).not.toMatch(/Secretnom|Autrenom|1980/);
	});
	it('un défunt devenu vivant par le chat : l’ancien nom de famille ne ressort pas', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const [p] = await db.select().from(persons).where(eq(persons.id, 'andre'));
		await o.gestionnaires.modifier_personne({ id: 'andre', champs: { vivant: true }, source: 'témoignage de Marie' });
		const m = o.modifications.find((x) => x.table === 'persons')!;
		expect(JSON.stringify(m)).not.toContain(p.surname || 'sans-nom-impossible');
		expect(m.avant).toEqual({ vivant: 'non' });
		expect(m.apres).toEqual({ vivant: 'oui' });
	});
});

describe('durcissement (vague finale)', () => {
	it('chercher_personnes : un vivant ne se trouve pas par son nom de famille', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Paul', nom: 'Zorglub', vivant: true, source: 'témoignage de Marie' });
		const par = async (q: string) => texte(await o.gestionnaires.chercher_personnes({ q }));
		expect(await par('Zorglub')).toMatch(/Aucune personne/);
		expect(await par('Paul Zorglub')).toMatch(/Aucune personne/);
		expect(await par('Paul')).toMatch(/Paul/);
		expect(await par('Paul')).not.toMatch(/Zorglub/);
	});
	it('une source « témoignage » ne garde que le prénom de l’auteur saisi', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie Dupont' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Léon', vivant: false, source: 'témoignage de Marie Dupont, 3 décembre 2026' });
		const labels = (await db.select().from(sources)).map((s) => s.label);
		expect(labels).toContain('témoignage de Marie, 3 décembre 2026');
		expect(labels.join('|')).not.toMatch(/Dupont/);
	});
	it('né il y a moins de 100 ans, sans décès : forcé vivant, même si le modèle dit défunt', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Récent', nom: 'Secret', vivant: false, naissance: String(new Date().getFullYear() - 40), source: 'témoignage de Marie' });
		const [p] = await db.select().from(persons).where(eq(persons.given, 'Récent'));
		expect(p!.living).toBe(true);
		await o.gestionnaires.ajouter_personne({ prenom: 'Ancien', vivant: false, naissance: '1850', source: 'témoignage de Marie' });
		const [q] = await db.select().from(persons).where(eq(persons.given, 'Ancien'));
		expect(q!.living).toBe(false);
		await o.gestionnaires.ajouter_personne({ prenom: 'Mort', vivant: false, naissance: String(new Date().getFullYear() - 60), deces: String(new Date().getFullYear() - 10), source: 'témoignage de Marie' });
		const [r] = await db.select().from(persons).where(eq(persons.given, 'Mort'));
		expect(r!.living).toBe(false);
	});
});
