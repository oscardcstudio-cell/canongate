import { describe, expect, it } from 'vitest';
import { safeBack } from './safe-back';

const origin = 'https://canongate.example';

describe('safeBack', () => {
	it.each([
		['/\t/evil.com'],
		['//evil.com'],
		['/\\evil.com'],
		['\\\\evil.com'],
		['https://evil.com'],
		['/.//evil.com'],
		['/..//evil.com'],
		['/a/..//evil.com'],
		['/%2e//evil.com'],
		['/\n/evil.com'],
		['javascript:alert(1)'],
		[null],
		['']
	])('%j renvoie à l’accueil', (raw) => {
		expect(safeBack(raw, origin)).toBe('/');
	});

	it('garde un chemin du site avec sa requête', () => {
		expect(safeBack('/personnes/andre?x=1', origin)).toBe('/personnes/andre?x=1');
	});

	it('accepte une adresse complète de ce même site, réduite à son chemin', () => {
		expect(safeBack(`${origin}/lieux/beauvais`, origin)).toBe('/lieux/beauvais');
	});
});
