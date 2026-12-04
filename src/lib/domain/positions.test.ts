import { describe, expect, it } from 'vitest';
import { persons, residences } from '../../../tests/fixtures/canon-data';
import { positionsAt } from './positions';

const placeOf = (year: number, personId: string) =>
	positionsAt(year, residences, persons).find((p) => p.personId === personId);

describe('positionsAt', () => {
	it('suit André de Villardonnel à Beauvais puis Bongenoult', () => {
		expect(placeOf(1771, 'andre')?.placeId).toBe('villardonnel');
		expect(placeOf(1773, 'andre')?.placeId).toBe('beauvais');
		expect(placeOf(1780, 'andre')?.placeId).toBe('bongenoult');
	});

	it("prend la résidence la plus récente l'année de la bascule", () => {
		expect(placeOf(1772, 'andre')?.placeId).toBe('beauvais');
	});

	it('retire André après son décès (1801)', () => {
		expect(placeOf(1801, 'andre')?.placeId).toBe('bongenoult');
		expect(placeOf(1802, 'andre')).toBeUndefined();
	});

	it("n'affiche jamais une personne sans résidence", () => {
		const ids = new Set(positionsAt(1700, residences, persons).map((p) => p.personId));
		const withResidence = new Set(residences.map((r) => r.personId));
		for (const id of ids) expect(withResidence.has(id)).toBe(true);
		const lonely = positionsAt(1700, residences, [...persons, { id: 'sans-residence' }]);
		expect(lonely.find((p) => p.personId === 'sans-residence')).toBeUndefined();
	});

	it('place Louis à Canongate (Édimbourg) en 1590, statut fait (mémoire de la famille)', () => {
		expect(placeOf(1590, 'louis')).toEqual({
			personId: 'louis',
			placeId: 'ecosse',
			status: 'fait'
		});
	});

	it("ne retourne rien hors de toute résidence", () => {
		expect(positionsAt(1500, residences, persons)).toEqual([]);
	});
});
