import { afterAll, beforeEach, describe, expect, it } from 'vitest';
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
		const [p] = await db.select().from(persons).where(eq(persons.given, 'Marie'));
		expect(p.id).toMatch(/^marie-dupont-[0-9a-f]{4}$/);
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
		const r = await o.gestionnaires.modifier_personne({ id: 'personne-fantome', champs: { notes: 'x' } });
		expect(r.isError).toBe(true);
		expect(texte(r)).toMatch(/personne-fantome/);
		expect(await compte()).toEqual(avant);
		expect(o.modifications).toEqual([]);
	});

	it('modifier_personne met à jour et se laisse annuler', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		const [avant] = await db.select().from(persons).where(eq(persons.id, 'andre'));
		const r = await o.gestionnaires.modifier_personne({ id: 'andre', champs: { notes: 'Nouvelle note' } });
		expect(r.isError).toBeFalsy();
		const [apres] = await db.select().from(persons).where(eq(persons.id, 'andre'));
		expect(apres.notes).toBe('Nouvelle note');
		expect(o.modifications[0].resume).toMatch(/^Modifié : /);
		await undoChange(db, o.modifications[0].logId, 'Marie');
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
			await o.gestionnaires.modifier_personne({ id: mauvais, champs: { notes: 'x' } }),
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
		const o = creerOutilsArchive(db, { auteur: 'Marie', depotId: id });
		const t = texte(await o.gestionnaires.lire_depot({}));
		expect(t).toContain(join(dir, id, 'lettre.pdf'));
		const sans = creerOutilsArchive(db, { auteur: 'Marie' });
		expect((await sans.gestionnaires.lire_depot({})).isError).toBe(true);
	});
});
