import { beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from '../import/demo';
import { listIndex, loadPerson, loadPlace } from './fiches';

let db: Db;
beforeAll(async () => {
	db = await createTestDb();
	await importDemo(db, canonData);
});

describe('fiches', () => {
	it('fiche d’André : naissance, décès non vérifié, famille, source, trous', async () => {
		const a = (await loadPerson(db, 'andre'))!;
		expect(a.birth?.date).toBe('1730');
		expect(a.death?.status).toBe('non_verifie');
		expect(a.family.find((f) => f.person.id === 'gabriel')?.relation).toBe('Parent');
		expect(a.family.find((f) => f.person.id === 'reine')?.relation).toBe('Conjointe');
		expect(a.sources.map((s) => s.id)).toContain('chaix');
		expect(a.gaps).toContain('Acte de décès à vérifier');
		expect(a.generation).toBe(6);
	});
	it('fiche de Bongenoult : André et Henri avec leurs périodes', async () => {
		const p = (await loadPlace(db, 'bongenoult'))!;
		const andre = p.residents.find((r) => r.person.id === 'andre')!;
		expect(andre.period).toBe('1774 – 1801');
		expect(p.residents.some((r) => r.person.id === 'henri')).toBe(true);
	});
	it('inconnus : null', async () => {
		expect(await loadPerson(db, 'nobody')).toBeNull();
		expect(await loadPlace(db, 'nowhere')).toBeNull();
	});
	it('accueil : personnes par génération, lieux', async () => {
		const i = await listIndex(db);
		expect(i.persons[0].id).toBe('louis');
		expect(i.places.length).toBe(8);
	});
});
