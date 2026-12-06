import { beforeEach, describe, expect, it, vi } from 'vitest';
import { and, desc, eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { applyChange } from '../archive/changes';
import { exportCanonData } from '../archive/canon-data';
import { changeLog, filiations, persons, residences, unions } from '../db/schema';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo, syncDemo } from './demo';
import { FamilleError, importFamille, lireFamille, type FamilleInput } from './famille';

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
