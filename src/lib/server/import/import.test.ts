import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { changeLog, events, filiations, persons, places, unions } from '../db/schema';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from './demo';
import { importGedcom, gedcomDateToFuzzy } from './gedcom';

const mini = readFileSync(fileURLToPath(new URL('../../../../tests/fixtures/mini.ged', import.meta.url)), 'utf8');
let db: Db;
beforeEach(async () => {
	db = await createTestDb();
});

describe('importDemo', () => {
	it('importe 13 personnes, 8 lieux, 13 événements narratifs + 6 naissances/décès, statuts conservés', async () => {
		const r = await importDemo(db, canonData);
		expect([r.persons, r.places, r.events]).toEqual([13, 8, 19]);
		expect(await db.select().from(persons)).toHaveLength(13);
		const byId = Object.fromEntries((await db.select().from(events)).map((e) => [e.id, e.status]));
		expect(byId.e1813).toBe('deduction');
		expect(await db.select().from(events)).toHaveLength(19);
		const [dAndre] = await db.select().from(events).where(eq(events.id, 'deces-andre'));
		expect(dAndre.status).toBe('non_verifie');
		expect(dAndre.date).toEqual({ kind: 'exact', from: '1801-02-22' });
		expect(dAndre.placeId).toBe('beauvais');
		const [nAndre] = await db.select().from(events).where(eq(events.id, 'naissance-andre'));
		expect([nAndre.status, nAndre.date]).toEqual(['fait', { kind: 'exact', from: '1730' }]);
		expect(byId.e1218).toBe('non_verifie');
		const [pierre1] = await db.select().from(filiations).where(eq(filiations.childId, 'pierre1'));
		expect(pierre1.status).toBe('deduction');
		expect((await db.select().from(unions)).length).toBe(2);
		const [oscar] = await db.select().from(persons).where(eq(persons.id, 'oscar'));
		expect(oscar.living).toBe(true);
		const log = await db.select().from(changeLog);
		expect(log.every((l) => l.origin === 'import')).toBe(true);
	});
});

describe('importGedcom', () => {
	it('garde les deux Pierre distincts, reliés parent → enfant', async () => {
		const r = await importGedcom(db, mini, 'oscar');
		expect(r.persons).toBe(3);
		const pierres = await db.select().from(persons).where(eq(persons.given, 'Pierre'));
		expect(pierres.map((p) => p.externalId).sort()).toEqual(['@I1@', '@I3@']);
		const fil = await db.select().from(filiations);
		expect(fil.map((f) => `${f.parentId}>${f.childId}`)).toContain('ged-i1>ged-i3');
		expect((await db.select().from(unions))[0].date).toEqual({ kind: 'exact', from: '1775-03-12' });
		expect((await db.select().from(places)).length).toBe(1);
	});

	it('convertit les dates GEDCOM', async () => {
		expect(gedcomDateToFuzzy('ABT 1750')).toEqual({ kind: 'about', from: '1750' });
		expect(gedcomDateToFuzzy('BET 1802 AND 1805')).toEqual({ kind: 'between', from: '1802', to: '1805' });
		expect(gedcomDateToFuzzy('BEF 1790')).toEqual({ kind: 'before', from: '1790' });
		expect(gedcomDateToFuzzy('AFT 1790')).toEqual({ kind: 'after', from: '1790' });
		expect(gedcomDateToFuzzy('12 MAR 1772')).toEqual({ kind: 'exact', from: '1772-03-12' });
		expect(gedcomDateToFuzzy('MAR 1772')).toEqual({ kind: 'exact', from: '1772-03' });
		expect(gedcomDateToFuzzy('n’importe quoi')).toBeNull();
		await importGedcom(db, mini, 'oscar');
		const ev = await db.select().from(events);
		expect(ev.find((e) => e.id === 'ged-i1-birt')!.date).toEqual({ kind: 'about', from: '1750' });
		expect(ev.find((e) => e.id === 'ged-i3-deat')!.date).toEqual({ kind: 'between', from: '1802', to: '1805' });
	});

	it('un second import n’ajoute rien et prévient une fois par personne', async () => {
		await importGedcom(db, mini, 'oscar');
		const before = [persons, places, events, unions, filiations].map(async (t) => (await db.select().from(t)).length);
		const counts = await Promise.all(before);
		const r = await importGedcom(db, mini, 'oscar');
		expect([r.persons, r.places, r.events]).toEqual([0, 0, 0]);
		expect(r.warnings).toHaveLength(3);
		const after = await Promise.all([persons, places, events, unions, filiations].map(async (t) => (await db.select().from(t)).length));
		expect(after).toEqual(counts);
	});
});
