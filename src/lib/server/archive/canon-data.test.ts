import { beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from '../import/demo';
import { applyChange } from './changes';
import { exportCanonData } from './canon-data';

// data.js complet (forme riche : generation, actif, statut, inconnus, monde, blason…)
const statique = canonData as unknown as Record<string, any>;
const lecteur = { role: 'lecteur' } as const;

let db: Db;
beforeAll(async () => {
	db = await createTestDb();
	await importDemo(db, canonData);
});

describe('exportCanonData : base démo', () => {
	it('18 personnes, 10 lieux, mêmes identifiants et statuts que data.js', async () => {
		const out = await exportCanonData(db, lecteur);
		expect(out.persons).toHaveLength(18);
		expect(out.places).toHaveLength(10);
		expect(out.persons.map((p) => p.id).sort()).toEqual(statique.persons.map((p: any) => p.id).sort());
		expect(out.places.map((p) => p.id).sort()).toEqual(statique.places.map((p: any) => p.id).sort());
		for (const p of statique.persons) {
			const o = out.persons.find((x) => x.id === p.id)!;
			expect(o.statut, p.id).toBe(p.statut);
			expect(o.parents, p.id).toEqual(p.parents);
			expect([...o.conjoints].sort(), p.id).toEqual([...p.conjoints].sort());
			expect(o.sources, p.id).toEqual(p.vivant ? [] : (p.sources ?? []));   // un vivant sort sans sources (masquage)
			expect(o.generation, p.id).toBe(p.generation);
			expect(o.parentStatut, p.id).toBe(p.parentStatut);
			expect(o.fonction, p.id).toBe(p.fonction);
			expect(o.note, p.id).toBe(p.note);
			expect(o.naissance ?? null, p.id).toEqual(p.naissance ?? null);
			expect(o.deces ?? null, p.id).toEqual(p.deces ?? null);
			expect(o.inconnus, p.id).toEqual(p.inconnus);
			expect(!!o.placeholder, p.id).toBe(!!p.placeholder);
			expect(o.actif, p.id).toEqual(p.actif);
		}
		for (const l of statique.places) {
			const o = out.places.find((x) => x.id === l.id)!;
			expect(o.statut, l.id).toBe(l.statut);
			expect(o.nom).toBe(l.nom);
			expect(o.lat).toBeCloseTo(l.lat, 3);
			expect(o.role).toBe(l.role);
			expect(o.periode).toBe(l.periode);
			expect(o.sources).toEqual(l.sources);
			expect(o.nomsHistoriques).toEqual(l.nomsHistoriques);
		}
		expect(out.events.map((e) => e.id).sort()).toEqual(statique.events.map((e: any) => e.id).sort());
		for (const e of statique.events) {
			const o = out.events.find((x) => x.id === e.id)!;
			expect(o).toMatchObject({ annee: e.annee, titre: e.titre, lieu: e.lieu, statut: e.statut, source: e.source });
			expect([...o.personnes].sort()).toEqual([...e.personnes].sort());
		}
		expect(out.residences).toHaveLength(statique.residences.length);
		for (const r of statique.residences)
			expect(out.residences).toContainEqual({ personne: r.personne, lieu: r.lieu, de: r.de, a: r.a, statut: r.statut ?? 'fait' });
		expect(out.sources).toEqual(statique.sources);
	});

	it('monde, blason et documents repris de data.js (pas en base)', async () => {
		const out = await exportCanonData(db, lecteur);
		expect(out.monde).toEqual(statique.monde);
		expect(out.blason).toEqual(statique.blason);
		expect(out.documents).toEqual(statique.documents);
	});

	it('un vivant sort en prénom seul, sans fonction ni dates', async () => {
		const vdb = await createTestDb();
		await importDemo(vdb, canonData);
		await applyChange(vdb, { table: 'persons', rowId: 'oscar', op: 'update', values: { surname: 'Secretnom', notes: 'Habite rue X' } }, 'test', 'form');
		const out = await exportCanonData(vdb, lecteur);
		const o = out.persons.find((p) => p.id === 'oscar')!;
		expect(o.prenom).toBe('Oscar');
		expect(o.nom).toBe('');
		expect(o.vivant).toBe(true);
		expect(o.fonction).toBeUndefined();
		expect(o.note).toBeUndefined();
		expect(JSON.stringify(out)).not.toContain('Secretnom');
		expect(JSON.stringify(out)).not.toContain('rue X');
		// un admin voit tout
		const full = await exportCanonData(vdb, { role: 'admin' });
		expect(full.persons.find((p) => p.id === 'oscar')!.nom).toBe('Secretnom');
	});
});

describe('exportCanonData : suit la base', () => {
	it('renommer henri en « Henri-Jean » se voit dans la sortie', async () => {
		const mdb = await createTestDb();
		await importDemo(mdb, canonData);
		await applyChange(mdb, { table: 'persons', rowId: 'henri', op: 'update', values: { given: 'Henri-Jean' } }, 'Test', 'chat');
		const out = await exportCanonData(mdb, lecteur);
		expect(out.persons.find((p) => p.id === 'henri')!.prenom).toBe('Henri-Jean');
	});
});

describe('exportCanonData : données de la base jamais fiables', () => {
	it('écarte une personne à l’identifiant piégé, et tout ce qui la désigne', async () => {
		const mal = 'x" onmouseover="a';
		const xdb = await createTestDb();
		await importDemo(xdb, canonData);
		await applyChange(xdb, { table: 'persons', rowId: mal, op: 'insert', values: { given: 'Piège', surname: 'X' } }, 'T', 'chat');
		await applyChange(xdb, { table: 'filiations', rowId: `henri|${mal}`, op: 'insert', values: { parentId: 'henri', childId: mal, kind: 'naturelle', status: 'fait' } }, 'T', 'chat');
		await applyChange(xdb, { table: 'residences', rowId: 'res-mal', op: 'insert', values: { personId: mal, placeId: 'beauvais', from: { kind: 'exact', from: '1800' }, to: { kind: 'exact', from: '1810' }, status: 'fait' } }, 'T', 'chat');
		const out = await exportCanonData(xdb, lecteur);
		expect(out.persons).toHaveLength(18);
		expect(JSON.stringify(out)).not.toContain('onmouseover');
		expect(out.residences).toHaveLength(statique.residences.length);
		expect(out.persons.find((p) => p.id === 'henri')!.parents).toEqual(['andre', 'reine']);
	});

	it('une source en javascript: sort sans adresse ; un statut inconnu devient « non vérifié »', async () => {
		const xdb = await createTestDb();
		await importDemo(xdb, canonData);
		await applyChange(xdb, { table: 'sources', rowId: 'mal', op: 'insert', values: { label: 'Piège', url: 'javascript:alert(1)', kind: 'web' } }, 'T', 'chat');
		await applyChange(xdb, { table: 'events', rowId: 'e1737', op: 'update', values: { status: 'certain' } }, 'T', 'chat');
		await applyChange(xdb, { table: 'events', rowId: 'e1763', op: 'update', values: { status: 'temoignage' } }, 'T', 'chat');
		const out = await exportCanonData(xdb, lecteur);
		expect(out.sources.mal.url).toBeNull();
		expect(out.sources.chaix.url).toMatch(/^https:/);
		expect(out.events.find((e) => e.id === 'e1737')!.statut).toBe('non_verifie');
		expect(out.events.find((e) => e.id === 'e1763')!.statut).toBe('temoignage');
	});
});
