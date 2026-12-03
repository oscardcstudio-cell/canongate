import { describe, expect, it } from 'vitest';
import { formatFuzzyDate, parseFuzzyDate, sortKey, yearRange } from './fuzzy-date';

describe('parseFuzzyDate', () => {
	it('lit les formes acceptées', () => {
		expect(parseFuzzyDate('vers 1750')).toEqual({ kind: 'about', from: '1750' });
		expect(parseFuzzyDate('entre 1802 et 1805')).toEqual({ kind: 'between', from: '1802', to: '1805' });
		expect(parseFuzzyDate('1772-03-24')).toEqual({ kind: 'exact', from: '1772-03-24' });
		expect(parseFuzzyDate('1772-03')).toEqual({ kind: 'exact', from: '1772-03' });
		expect(parseFuzzyDate('1772')).toEqual({ kind: 'exact', from: '1772' });
		expect(parseFuzzyDate('avant 1790')).toEqual({ kind: 'before', from: '1790' });
		expect(parseFuzzyDate('après 1790')).toEqual({ kind: 'after', from: '1790' });
	});

	it('tolère casse, espaces et « apres » sans accent', () => {
		expect(parseFuzzyDate('  Vers  1750 ')).toEqual({ kind: 'about', from: '1750' });
		expect(parseFuzzyDate('Apres 1790')).toEqual({ kind: 'after', from: '1790' });
	});

	it('refuse ce qui n’est pas une date', () => {
		expect(parseFuzzyDate('n’importe quoi')).toBeNull();
		expect(parseFuzzyDate('')).toBeNull();
		expect(parseFuzzyDate('1772-13')).toBeNull();
		expect(parseFuzzyDate('1772-02-30')).toBeNull();
		expect(parseFuzzyDate('entre 1805 et 1802')).toBeNull();
		expect(parseFuzzyDate('vers')).toBeNull();
	});
});

describe('formatFuzzyDate', () => {
	it('écrit en français', () => {
		expect(formatFuzzyDate({ kind: 'exact', from: '1772-03-24' })).toBe('24 mars 1772');
		expect(formatFuzzyDate({ kind: 'exact', from: '1750-06-01' })).toBe('1er juin 1750');
		expect(formatFuzzyDate({ kind: 'exact', from: '1772-03' })).toBe('mars 1772');
		expect(formatFuzzyDate({ kind: 'exact', from: '1772' })).toBe('1772');
		expect(formatFuzzyDate({ kind: 'about', from: '1750' })).toBe('vers 1750');
		expect(formatFuzzyDate({ kind: 'before', from: '1790' })).toBe('avant 1790');
		expect(formatFuzzyDate({ kind: 'after', from: '1790' })).toBe('après 1790');
		expect(formatFuzzyDate({ kind: 'between', from: '1802', to: '1805' })).toBe('entre 1802 et 1805');
	});
});

describe('yearRange', () => {
	it('donne la fourchette d’années', () => {
		expect(yearRange({ kind: 'about', from: '1750' })).toEqual([1745, 1755]);
		expect(yearRange({ kind: 'exact', from: '1772-03-24' })).toEqual([1772, 1772]);
		expect(yearRange({ kind: 'between', from: '1802', to: '1805' })).toEqual([1802, 1805]);
		expect(yearRange({ kind: 'before', from: '1790' })).toEqual([1790, 1790]);
		expect(yearRange({ kind: 'after', from: '1790' })).toEqual([1790, 1790]);
	});
});

describe('sortKey', () => {
	const order = (inputs: string[]) =>
		inputs
			.map((s) => parseFuzzyDate(s)!)
			.sort((a, b) => sortKey(a) - sortKey(b))
			.map(formatFuzzyDate);

	it('mélange dates floues et précises dans un ordre lisible', () => {
		expect(order(['1750-06-01', 'vers 1750', 'avant 1790', '1790'])).toEqual([
			'vers 1750',
			'1er juin 1750',
			'avant 1790',
			'1790'
		]);
	});

	it('place « après » juste derrière la date et « entre » au milieu', () => {
		expect(order(['après 1790', '1790', 'entre 1802 et 1805', '1804'])).toEqual([
			'1790',
			'après 1790',
			'entre 1802 et 1805',
			'1804'
		]);
	});

	it('est stable : deux appels donnent la même clé', () => {
		const d = parseFuzzyDate('vers 1750')!;
		expect(sortKey(d)).toBe(sortKey(d));
	});
});
