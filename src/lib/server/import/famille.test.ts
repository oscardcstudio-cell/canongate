import { beforeEach, describe, expect, it, vi } from 'vitest';
import { and, desc, eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { applyChange } from '../archive/changes';
import { exportCanonData } from '../archive/canon-data';
import { changeLog, filiations, persons, recits, residences, sources, unions } from '../db/schema';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo, syncDemo } from './demo';
import { FamilleError, importFamille, lireFamille, type FamilleInput, type FamilleRecit } from './famille';

let db: Db;
vi.mock('../db/client', () => ({ getDb: async () => db }));

const jeu = (): FamilleInput => ({
	persons: [
		{
			id: 'test-pere',
			remplace: 'pere',
			prenom: 'Prénomtest',
			nom: 'Fictif',
			sexe: 'M',
			vivant: true,
			parents: ['andre2', 'marieange'],
			conjoints: ['test-mere'],
			naissance: { annee: 1950, lieu: 'paris' }
		},
		{ id: 'test-mere', prenom: 'Mèretest', nom: 'Fictive', sexe: 'F', vivant: true, parents: [], conjoints: ['test-pere'] },
		{ id: 'test-cousin', prenom: 'Cousintest', nom: 'Fictif', vivant: true, parents: ['andre2'], conjoints: [] }
	],
	residences: [{ personne: 'test-mere', lieu: 'paris', de: 1980, a: 2000 }],
	events: [{ id: 'test-ev', annee: 1975, titre: 'Mariage fictif', personnes: ['test-pere', 'test-mere'] }]
});

beforeEach(async () => {
	db = await createTestDb();
	await importDemo(db, canonData);
});

const tous = () => db.select().from(persons);

describe('importFamille', () => {
	it('ajoute les vivants, filiations, unions, résidences et événements par applyChange (origine import, auteur famille.json)', async () => {
		const avant = (await tous()).length;
		const r = await importFamille(db, jeu());
		expect(r.ajoutes).toBeGreaterThan(0);
		expect(r.ignores).toBe(0);
		// pere remplacé : 2 nouvelles personnes seulement (pas de ligne test-pere)
		expect(await tous()).toHaveLength(avant + 2);
		expect((await tous()).find((p) => p.id === 'test-pere')).toBeUndefined();
		const mere = (await tous()).find((p) => p.id === 'test-mere')!;
		expect(mere.living).toBe(true);
		const unionsMere = (await db.select().from(unions)).filter((u) => [u.aId, u.bId].includes('test-mere'));
		expect(unionsMere.map((u) => [u.aId, u.bId].sort())).toEqual([['pere', 'test-mere']]);
		expect(await db.select().from(residences).where(eq(residences.personId, 'test-mere'))).toHaveLength(1);
		const log = (await db.select().from(changeLog)).filter((l) => l.author === 'famille.json');
		expect(log.length).toBeGreaterThan(5);
		expect(log.every((l) => l.origin === 'import')).toBe(true);
	});

	it('est idempotent : relancer ne duplique rien et ne change rien', async () => {
		await importFamille(db, jeu());
		const n = (await db.select().from(changeLog)).length;
		const r = await importFamille(db, jeu());
		expect(r).toEqual({ ajoutes: 0, misAJour: 0, ignores: 0 });
		expect(await db.select().from(changeLog)).toHaveLength(n);
	});

	it('remplace: "pere" met à jour la ligne pere, enfants et parents conservés', async () => {
		await importFamille(db, jeu());
		const [pere] = await db.select().from(persons).where(eq(persons.id, 'pere'));
		expect([pere.given, pere.surname, pere.living]).toEqual(['Prénomtest', 'Fictif', true]);
		const parents = await db.select().from(filiations).where(eq(filiations.childId, 'pere'));
		expect(parents.map((f) => f.parentId).sort()).toEqual(['andre2', 'marieange']);
		const [oscarLien] = await db.select().from(filiations).where(and(eq(filiations.parentId, 'pere'), eq(filiations.childId, 'oscar')));
		expect(oscarLien).toBeTruthy();
		// l'export ne présente plus la ligne comme un emplacement vide
		const out = await exportCanonData(db, { role: 'lecteur' });
		const p = out.persons.find((x) => x.id === 'pere')!;
		expect(p.prenom).toBe('Prénomtest');
		expect(p.placeholder).toBeUndefined();
		expect(out.persons.find((x) => x.id === 'test-pere')).toBeUndefined();
	});

	it('une démo resynchronisée ne reprend pas la ligne pere', async () => {
		await syncDemo(db, canonData);
		await importFamille(db, jeu());
		const r = await syncDemo(db, canonData);
		expect(r.misAJour).toBe(0);
		const [pere] = await db.select().from(persons).where(eq(persons.id, 'pere'));
		expect(pere.given).toBe('Prénomtest');
	});

	it('complète oscar sans effacer ses autres champs', async () => {
		const [avant] = await db.select().from(persons).where(eq(persons.id, 'oscar'));
		await importFamille(db, { persons: [{ id: 'oscar', prenom: 'Oscar', nom: 'Fictif', parents: ['pere'], conjoints: [] }] });
		const [apres] = await db.select().from(persons).where(eq(persons.id, 'oscar'));
		expect(apres.surname).toBe('Fictif');
		expect([apres.sex, apres.living]).toEqual([avant.sex, avant.living]);
	});

	it('ne remplace pas une ligne modifiée par le chat', async () => {
		await importFamille(db, jeu());
		await applyChange(db, { table: 'persons', rowId: 'test-mere', op: 'update', values: { notes: 'écrit par le chat' } }, 'chat', 'chat');
		await applyChange(db, { table: 'persons', rowId: 'pere', op: 'update', values: { given: 'Chat' } }, 'chat', 'chat');
		const modifie = jeu();
		modifie.persons[1].note = 'nouvelle note du fichier';
		modifie.persons[0].note = 'note du fichier';
		const r = await importFamille(db, modifie);
		expect(r).toEqual({ ajoutes: 0, misAJour: 0, ignores: 2 });
		const [m] = await db.select().from(persons).where(eq(persons.id, 'test-mere'));
		expect(m.notes).toBe('écrit par le chat');
		const [p] = await db.select().from(persons).where(eq(persons.id, 'pere'));
		expect(p.given).toBe('Chat');
		const [dernier] = await db.select().from(changeLog).orderBy(desc(changeLog.id)).limit(1);
		expect(dernier.author).toBe('chat');
	});

	it('met à jour une ligne qu’il a lui-même écrite', async () => {
		await importFamille(db, jeu());
		const modifie = jeu();
		modifie.persons[1].note = 'nouvelle note du fichier';
		expect(await importFamille(db, modifie)).toEqual({ ajoutes: 0, misAJour: 1, ignores: 0 });
	});

	it('ne ressuscite pas ce qu’un humain a supprimé', async () => {
		await importFamille(db, jeu());
		await applyChange(db, { table: 'residences', rowId: 'famille-res-test-mere-paris-1980', op: 'delete' }, 'chat', 'chat');
		expect(await importFamille(db, jeu())).toEqual({ ajoutes: 0, misAJour: 0, ignores: 1 });
	});

	it('les vivants sortent en entier de l’export public, masqués seulement avec CANON_MASQUER_VIVANTS=1', async () => {
		await importFamille(db, jeu());
		delete process.env.CANON_MASQUER_VIVANTS;
		const ouvert = await exportCanonData(db, { role: 'lecteur' });
		const mere = ouvert.persons.find((p) => p.id === 'test-mere')!;
		expect([mere.prenom, mere.nom, mere.vivant]).toEqual(['Mèretest', 'Fictive', true]);
		expect(ouvert.residences.some((r) => r.personne === 'test-mere')).toBe(true);
		expect(ouvert.events.some((e) => e.id === 'test-ev')).toBe(true);
		process.env.CANON_MASQUER_VIVANTS = '1';
		try {
			const masque = await exportCanonData(db, { role: 'lecteur' });
			expect(masque.persons.find((p) => p.id === 'test-mere')!.nom).toBe('');
			expect(masque.residences.some((r) => r.personne === 'test-mere')).toBe(false);
		} finally {
			delete process.env.CANON_MASQUER_VIVANTS;
		}
	});

	it('refuse sans rien écrire une référence inconnue', async () => {
		const n = (await db.select().from(changeLog)).length;
		const mauvais = jeu();
		mauvais.persons[2].parents = ['personne-inconnue'];
		await expect(importFamille(db, mauvais)).rejects.toBeInstanceOf(FamilleError);
		await expect(importFamille(db, { persons: [{ id: 'x', prenom: 'X', nom: '', remplace: 'nexistepas' }] })).rejects.toBeInstanceOf(FamilleError);
		expect(await db.select().from(changeLog)).toHaveLength(n);
	});

	it('lireFamille refuse un corps mal formé', () => {
		expect(() => lireFamille(null)).toThrow(FamilleError);
		expect(() => lireFamille({ persons: [{ id: 'Pas Sain', prenom: 'a', nom: 'b' }] })).toThrow(FamilleError);
		expect(() => lireFamille({ persons: [{ id: 'a', prenom: 'a', nom: 'b' }, { id: 'a', prenom: 'a', nom: 'b' }] })).toThrow(FamilleError);
	});
});

const recit = (): FamilleRecit => ({
	id: 'test-recit',
	numero: 90,
	titre: 'Récit fictif',
	periode: '1950 – 2000',
	accroche: 'Une accroche fictive.',
	pourquoi: 'Parce que.',
	sections: [
		{
			texte: 'Un paragraphe fictif.',
			annee: 1975,
			camera: { lat: 48.85, lng: 2.35, zoom: 11 },
			personnes: ['test-pere', 'test-mere'],
			lieux: ['paris'],
			source: 'temoignage_oscar',
			contexte: { texte: 'Au même moment, fictif.', url: 'https://example.org/x' }
		}
	]
});

describe('récits privés', () => {
	it('upsert idempotent : ajoute, ne compte pas un récit identique, met à jour un récit modifié', async () => {
		const base = await importFamille(db, jeu());
		const avec = { ...jeu(), recits: [recit()] };
		const r1 = await importFamille(db, avec);
		expect(r1.ajoutes).toBe(1);
		const r2 = await importFamille(db, avec);
		expect(r2).toEqual({ ajoutes: 0, misAJour: 0, ignores: 0 });
		expect(base.ajoutes).toBeGreaterThan(0);
		const modifie = { ...avec, recits: [{ ...recit(), titre: 'Titre changé' }] };
		expect((await importFamille(db, modifie)).misAJour).toBe(1);
		const lignes = await db.select().from(recits);
		expect(lignes).toHaveLength(1);
		expect((lignes[0].data as FamilleRecit).titre).toBe('Titre changé');
		expect(lignes[0].auteur).toBe('famille.json');
	});

	it('les ids de personnes suivent `remplace` (test-pere devient pere)', async () => {
		await importFamille(db, { ...jeu(), recits: [recit()] });
		const [l] = await db.select().from(recits);
		expect((l.data as FamilleRecit).sections[0].personnes).toEqual(['pere', 'test-mere']);
	});

	it('exportCanonData renvoie les récits ; vides si le masquage est actif et le visiteur ne voit pas tout', async () => {
		await importFamille(db, { ...jeu(), recits: [recit()] });
		delete process.env.CANON_MASQUER_VIVANTS;
		const ouvert = await exportCanonData(db, { role: 'lecteur' });
		expect((ouvert.recits as { id: string }[]).map((r) => r.id)).toEqual(['test-recit']);
		process.env.CANON_MASQUER_VIVANTS = '1';
		try {
			expect((await exportCanonData(db, { role: 'lecteur' })).recits).toEqual([]);
			expect(((await exportCanonData(db, { role: 'admin' })).recits as unknown[]).length).toBe(1);
		} finally {
			delete process.env.CANON_MASQUER_VIVANTS;
		}
	});

	it('refuse un récit dont une personne, un lieu ou une source n’existe pas, sans rien écrire', async () => {
		for (const [k, v] of [['personnes', ['inconnu']], ['lieux', ['nulle-part']], ['source', 'source_inconnue']] as const) {
			const r = recit();
			(r.sections[0] as Record<string, unknown>)[k] = v;
			await expect(importFamille(db, { ...jeu(), recits: [r] })).rejects.toBeInstanceOf(FamilleError);
		}
		expect(await db.select().from(recits)).toHaveLength(0);
	});

	it('lireFamille valide strictement les récits', () => {
		const ok = { persons: [], recits: [recit()] };
		expect(() => lireFamille(ok)).not.toThrow();
		const casse = (f: (r: any) => void) => {
			const r: any = recit();
			f(r);
			expect(() => lireFamille({ persons: [], recits: [r] })).toThrow(FamilleError);
		};
		casse((r) => (r.id = 'Pas Sain'));
		casse((r) => (r.titre = ''));
		casse((r) => (r.titre = 'x'.repeat(201)));
		casse((r) => (r.accroche = 3));
		casse((r) => (r.sections = []));
		casse((r) => (r.sections[0].texte = ''));
		casse((r) => (r.sections[0].texte = 'x'.repeat(20001)));
		casse((r) => (r.sections[0].annee = '1975'));
		casse((r) => (r.sections[0].camera = { lat: 1, lng: 2 }));
		casse((r) => (r.sections[0].camera.zoom = '11'));
		casse((r) => (r.sections[0].personnes = ['Pas Sain']));
		casse((r) => (r.sections[0].lieux = 'paris'));
		casse((r) => (r.sections[0].contexte = { texte: 'x', url: 'javascript:alert(1)' }));
		expect(() => lireFamille({ persons: [], recits: [recit(), recit()] })).toThrow(FamilleError);
		expect(() => lireFamille({ persons: [], recits: 'x' })).toThrow(FamilleError);
	});
});

describe('sources privées', () => {
	const privee = { 'wiki-test': { label: 'Wikipédia, Prénomtest Fictif', url: 'https://fr.wikipedia.org/wiki/Test' }, 'fiche-test': { label: 'Fiche sans lien', url: null } };
	const avecSource = (): FamilleInput => {
		const r = recit();
		r.sections[0].source = 'wiki-test';
		return { ...jeu(), sources: privee, recits: [r] };
	};

	it('importées avant persons et recits : une source privée peut être citée par un récit ; upsert idempotent', async () => {
		const r1 = await importFamille(db, avecSource());
		expect(r1.ajoutes).toBeGreaterThan(0);
		expect((await db.select().from(sources).where(eq(sources.id, 'wiki-test')))[0]).toMatchObject({ label: privee['wiki-test'].label, kind: 'web' });
		expect((await db.select().from(sources).where(eq(sources.id, 'fiche-test')))[0].url).toBeNull();
		const log = (await db.select().from(changeLog)).filter((l) => l.tableName === 'sources' && l.rowId === 'wiki-test');
		expect(log.map((l) => [l.author, l.origin])).toEqual([['famille.json', 'import']]);
		expect(await importFamille(db, avecSource())).toEqual({ ajoutes: 0, misAJour: 0, ignores: 0 });
		const change = avecSource();
		change.sources!['wiki-test'].label = 'Autre libellé';
		expect((await importFamille(db, change)).misAJour).toBe(1);
	});

	it('exportCanonData les renvoie avec le récit qui les cite, et seulement alors', async () => {
		await importFamille(db, avecSource());
		delete process.env.CANON_MASQUER_VIVANTS;
		try {
			const ouvert = await exportCanonData(db, { role: 'lecteur' });
			expect(ouvert.sources['wiki-test']).toEqual(privee['wiki-test']);
			expect(ouvert.sources['fiche-test']).toBeUndefined(); // jamais citée : n'est pas exportée
			process.env.CANON_MASQUER_VIVANTS = '1';
			expect((await exportCanonData(db, { role: 'lecteur' })).sources['wiki-test']).toBeUndefined();
			expect((await exportCanonData(db, { role: 'admin' })).sources['wiki-test']).toBeDefined();
		} finally {
			process.env.CANON_MASQUER_VIVANTS = '1';
		}
	});

	it('une personne peut citer une source privée du même fichier', async () => {
		const j = jeu();
		j.persons[2].sources = ['wiki-test'];
		await importFamille(db, { ...j, sources: { 'wiki-test': privee['wiki-test'] } });
		expect(await db.select().from(sources).where(eq(sources.id, 'wiki-test'))).toHaveLength(1);
	});

	it('refuse de prendre la place d’une source publique, sans rien écrire', async () => {
		const n = (await db.select().from(changeLog)).length;
		await expect(importFamille(db, { ...jeu(), sources: { temoignage_oscar: { label: 'Piratée', url: null } } })).rejects.toBeInstanceOf(FamilleError);
		expect(await db.select().from(changeLog)).toHaveLength(n);
	});

	it('lireFamille accepte l’objet ou la liste, et valide strictement', () => {
		const objet = lireFamille({ persons: [], sources: privee });
		const liste = lireFamille({ persons: [], sources: [{ id: 'wiki-test', ...privee['wiki-test'] }, { id: 'fiche-test', label: 'Fiche sans lien' }] });
		expect(liste.sources).toEqual(objet.sources);
		const mal = (sources: unknown) => expect(() => lireFamille({ persons: [], sources })).toThrow(FamilleError);
		mal('x');
		mal({ 'Pas Sain': { label: 'a', url: null } });
		mal({ a: { label: '', url: null } });
		mal({ a: { label: 'x'.repeat(301), url: null } });
		mal({ a: { label: 'a', url: 'javascript:alert(1)' } });
		mal({ a: { label: 'a', url: 3 } });
		mal({ a: 'texte' });
		mal([{ id: 'a', label: 'a' }, { id: 'a', label: 'b' }]);
		mal([{ label: 'sans id' }]);
	});
});

describe('POST /api/import/famille', () => {
	const appel = async (init: { token?: string; corps?: string }) => {
		process.env.CANON_ADMIN_TOKEN = 'jeton';
		const { POST } = await import('../../../routes/api/import/famille/+server');
		const headers = new Headers({ 'content-type': 'application/json' });
		if (init.token) headers.set('authorization', `Bearer ${init.token}`);
		return POST({ request: new Request('http://localhost/api/import/famille', { method: 'POST', headers, body: init.corps ?? JSON.stringify(jeu()) }) } as never);
	};

	it('refuse sans jeton ou avec un mauvais jeton, et n’écrit rien', async () => {
		expect((await appel({})).status).toBe(401);
		expect((await appel({ token: 'faux' })).status).toBe(401);
		expect((await tous()).some((p) => p.id === 'test-mere')).toBe(false);
	});

	it('avec le jeton : applique et répond le compte', async () => {
		const r = await appel({ token: 'jeton' });
		expect(r.status).toBe(200);
		const j = await r.json();
		expect(j.ajoutes).toBeGreaterThan(0);
		expect(await (await appel({ token: 'jeton' })).json()).toEqual({ ajoutes: 0, misAJour: 0, ignores: 0 });
	});

	it('422 sur un fichier invalide, 400 sur du JSON cassé, 413 si trop gros', async () => {
		expect((await appel({ token: 'jeton', corps: JSON.stringify({ persons: [{ id: 'x' }] }) })).status).toBe(422);
		expect((await appel({ token: 'jeton', corps: '{' })).status).toBe(400);
		expect((await appel({ token: 'jeton', corps: ' '.repeat(1_000_001) })).status).toBe(413);
	});
});
