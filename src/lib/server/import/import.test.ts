import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { changeLog, eventPersons, events, filiations, persons, places, unions } from '../db/schema';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from './demo';
import { importGedcom, gedcomDateToFuzzy } from './gedcom';

const mini = readFileSync(fileURLToPath(new URL('../../../../tests/fixtures/mini.ged', import.meta.url)), 'utf8');
let db: Db;
beforeEach(async () => {
	db = await createTestDb();
});

describe('importDemo', () => {
	it('importe toutes les personnes, lieux, événements narratifs et naissances/décès de data.js, statuts conservés', async () => {
		const r = await importDemo(db, canonData);
		expect([r.persons, r.places]).toEqual([canonData.persons.length, canonData.places.length]);
		expect(r.events).toBeGreaterThan(canonData.events.length);
		expect(await db.select().from(persons)).toHaveLength(canonData.persons.length);
		const byId = Object.fromEntries((await db.select().from(events)).map((e) => [e.id, e.status]));
		expect(byId.e1813).toBe('deduction');
		expect(await db.select().from(events)).toHaveLength(r.events);
		const [dAndre] = await db.select().from(events).where(eq(events.id, 'deces-andre'));
		expect(dAndre.status).toBe('non_verifie');
		expect(dAndre.date).toEqual({ kind: 'exact', from: '1801-02-22' });
		expect(dAndre.placeId).toBe('beauvais');
		const [nAndre] = await db.select().from(events).where(eq(events.id, 'naissance-andre'));
		expect([nAndre.status, nAndre.date]).toEqual(['fait', { kind: 'exact', from: '1730-08-22' }]);
		expect(byId.e1248).toBe('fait');
		expect(byId.e1859).toBe('deduction');
		const [pierre1] = await db.select().from(filiations).where(eq(filiations.childId, 'pierre1'));
		expect(pierre1.status).toBe('deduction');
		// une union par couple distinct de `conjoints`
		const couples = new Set(canonData.persons.flatMap((p) => p.conjoints.map((c) => [p.id, c].sort().join('|'))));
		expect((await db.select().from(unions)).length).toBe(couples.size);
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
		expect(pierres.map((p) => p.externalId!.split(':')[1]).sort()).toEqual(['@I1@', '@I3@']);
		const fil = await db.select().from(filiations);
		expect(fil.map((f) => `${f.parentId}>${f.childId}`)).toHaveLength(2);
		const ids = (await db.select().from(persons)).map((p) => p.id);
		expect(ids.every((i) => /^ged-[0-9a-f]{8}-i\d$/.test(i))).toBe(true);
		const roles = await db.select().from(eventPersons);
		const roleOf = (e: string) => roles.filter((r) => r.eventId.endsWith(e)).map((r) => r.role);
		expect(roleOf('-i1-birt')).toEqual(['sujet']);
		expect(roleOf('-i3-deat')).toEqual(['sujet']);
		expect(roleOf('-marr')).toEqual(['epoux', 'epoux']);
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
		expect(ev.find((e) => e.id.endsWith('-i1-birt'))!.date).toEqual({ kind: 'about', from: '1750' });
		expect(ev.find((e) => e.id.endsWith('-i3-deat'))!.date).toEqual({ kind: 'between', from: '1802', to: '1805' });
	});

	it('deux fichiers différents numérotés @I1@ restent séparés, sans liens croisés', async () => {
		const other = `0 HEAD
1 SOUR AUTRE
1 GEDC
2 VERS 5.5.1
0 @I1@ INDI
1 NAME Jeanne /Roux/
1 SEX F
1 BIRT
2 DATE 1801
0 @I2@ INDI
1 NAME Paul /Roux/
1 SEX M
0 @F1@ FAM
1 WIFE @I1@
1 CHIL @I2@
0 TRLR
`;
		await importGedcom(db, mini, 'oscar');
		const r = await importGedcom(db, other, 'oscar');
		expect(r.persons).toBe(2);
		expect(r.warnings).toEqual([]);
		expect(await db.select().from(persons)).toHaveLength(5);
		const fil = await db.select().from(filiations);
		expect(fil).toHaveLength(3);
		const rouxIds = (await db.select().from(persons)).filter((p) => p.surname === 'Roux').map((p) => p.id);
		const cross = fil.filter((f) => rouxIds.includes(f.parentId) !== rouxIds.includes(f.childId));
		expect(cross).toEqual([]);
		const again = await importGedcom(db, mini, 'oscar');
		expect(again.persons).toBe(0);
		expect(await db.select().from(persons)).toHaveLength(5);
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
