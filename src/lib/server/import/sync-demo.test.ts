import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { applyChange } from '../archive/changes';
import { changeLog, filiations, persons, places, residences } from '../db/schema';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo, syncDemo } from './demo';
import { loadCanonData } from './load-canon-data';

const ancien = loadCanonData(
	fileURLToPath(new URL('../../../../tests/fixtures/data-ancien.js', import.meta.url))
);

let db: Db;
beforeEach(async () => {
	db = await createTestDb();
	await importDemo(db, ancien);
});

describe('syncDemo', () => {
	it('met une base issue d’un ancien data.js au niveau du nouveau', async () => {
		const avant = (await db.select().from(persons)).length;
		expect(avant).toBeLessThan(18);
		const r = await syncDemo(db, canonData);
		expect(r.ajoutes).toBeGreaterThan(0);
		expect(r.misAJour).toBeGreaterThan(0);
		expect(await db.select().from(persons)).toHaveLength(18);
		expect(await db.select().from(places)).toHaveLength(10);
		const [ecosse] = await db.select().from(places).where(eq(places.id, 'ecosse'));
		const voulu = canonData.places.find((p) => p.id === 'ecosse')!;
		expect(ecosse.name).toBe(voulu.nom);
		expect(ecosse.lat).toBeCloseTo(voulu.lat!, 3);
		expect(ecosse.name).not.toBe(ancien.places.find((p) => p.id === 'ecosse')!.nom);
		const [louis] = await db
			.select()
			.from(residences)
			.where(eq(residences.id, 'res-1'));
		expect([louis.personId, louis.placeId, louis.status]).toEqual(['louis', 'ecosse', 'temoignage']);
		const nouveauxParents = await db.select().from(filiations).where(eq(filiations.childId, 'pere'));
		const voulus = canonData.persons.find((p) => p.id === 'pere')!.parents;
		expect(nouveauxParents.map((f) => f.parentId)).toEqual(expect.arrayContaining(voulus));
		// jamais de suppression : un ancien parent éventuel reste en base
		const anciens = ancien.persons.find((p) => p.id === 'pere')!.parents;
		expect(nouveauxParents.map((f) => f.parentId)).toEqual(expect.arrayContaining(anciens));
		expect((await db.select().from(changeLog)).every((l) => l.origin === 'import')).toBe(true);
	});

	it('n’écrase pas ce que le chat a modifié', async () => {
		await syncDemo(db, canonData); // base à jour
		const [p] = await db.select().from(persons).where(eq(persons.id, 'oscar'));
		await applyChange(db, { table: 'persons', rowId: 'oscar', op: 'update', values: { notes: 'écrit par le chat' } }, 'chat', 'chat');
		const modifie = structuredClone(canonData);
		modifie.persons.find((x) => x.id === 'oscar')!.note = 'nouvelle note de data.js';
		const r = await syncDemo(db, modifie);
		expect(r).toEqual({ ajoutes: 0, misAJour: 0, ignores: 1 });
		const [apres] = await db.select().from(persons).where(eq(persons.id, 'oscar'));
		expect(apres.notes).toBe('écrit par le chat');
		expect(p.id).toBe('oscar');
	});

	it('met à jour une personne seulement touchée par l’import', async () => {
		const modifie = structuredClone(canonData);
		modifie.persons.find((x) => x.id === 'oscar')!.note = 'nouvelle note de data.js';
		await syncDemo(db, canonData);
		const r = await syncDemo(db, modifie);
		expect(r.misAJour).toBe(1);
		const [apres] = await db.select().from(persons).where(eq(persons.id, 'oscar'));
		expect(apres.notes).toContain('nouvelle note de data.js');
	});

	it('ne ressuscite pas ce qu’un humain a supprimé', async () => {
		await syncDemo(db, canonData);
		await applyChange(db, { table: 'residences', rowId: 'res-1', op: 'delete' }, 'chat', 'chat');
		const r = await syncDemo(db, canonData);
		expect(r).toEqual({ ajoutes: 0, misAJour: 0, ignores: 1 });
		expect(await db.select().from(residences).where(eq(residences.id, 'res-1'))).toHaveLength(0);
	});

	it('est idempotent', async () => {
		await syncDemo(db, canonData);
		const journal = (await db.select().from(changeLog)).length;
		expect(await syncDemo(db, canonData)).toEqual({ ajoutes: 0, misAJour: 0, ignores: 0 });
		expect(await db.select().from(changeLog)).toHaveLength(journal);
	});

	it('remplit aussi une base vide', async () => {
		const vide = await createTestDb();
		const r = await syncDemo(vide, canonData);
		expect(r.misAJour).toBe(0);
		expect(await vide.select().from(persons)).toHaveLength(18);
	});
});
