import { describe, it, expect } from 'vitest';
import { createTestDb } from '../db/test-db';
import { applyChange } from './changes';
import { searchPersons, normalizeName } from './search';

async function seed() {
	const db = await createTestDb();
	const add = (id: string, given: string, surname: string, nameVariants: string[] = []) =>
		applyChange(
			db,
			{ table: 'persons', rowId: id, op: 'insert', values: { id, given, surname, nameVariants } },
			'oscar',
			'import'
		);
	await add('a', 'André', 'Canongétes');
	await add('b', 'Marie', 'Canongettes');
	await add('c', 'Louis', 'Canongette');
	await add('d', 'Jean', 'Dupont', ['Canongetta']);
	await add('e', 'Paul', 'Martin');
	return db;
}

describe('normalizeName', () => {
	it('minuscules, sans accents, lettres doublées réduites, s final optionnel', () => {
		expect(normalizeName('Canongétes')).toBe(normalizeName('canongettes'));
		expect(normalizeName('CANONGETTES')).toBe('canongete');
		expect(normalizeName('Jean-Pierre  Dupont')).toBe('jean-piere dupont');
	});
});

describe('searchPersons', () => {
	it('retrouve Canongétes, Canongettes et Canongette depuis « canongette »', async () => {
		const db = await seed();
		const ids = (await searchPersons(db, 'canongette')).map((p) => p.id).sort();
		expect(ids).toEqual(['a', 'b', 'c']);
	});

	it('cherche aussi dans les variantes de nom', async () => {
		const db = await seed();
		const ids = (await searchPersons(db, 'canongetta')).map((p) => p.id);
		expect(ids).toEqual(['d']);
	});

	it('cherche prénom + nom, accents ignorés', async () => {
		const db = await seed();
		const ids = (await searchPersons(db, 'andre canongetes')).map((p) => p.id);
		expect(ids).toEqual(['a']);
	});

	it('requête vide : aucun résultat ; % et _ sont littéraux', async () => {
		const db = await seed();
		expect(await searchPersons(db, '  ')).toEqual([]);
		expect(await searchPersons(db, '%')).toEqual([]);
	});

	it('suit les mises à jour de nom', async () => {
		const db = await seed();
		await applyChange(
			db,
			{ table: 'persons', rowId: 'e', op: 'update', values: { surname: 'Canongettes' } },
			'oscar',
			'form'
		);
		const ids = (await searchPersons(db, 'canongette')).map((p) => p.id).sort();
		expect(ids).toEqual(['a', 'b', 'c', 'e']);
	});
});
