import { describe, expect, it } from 'vitest';
import { creerLimiteur, essayerTous } from './limite';

describe('limiteur', () => {
	it('30 messages par heure et par adresse, le 31e est refusé', () => {
		let t = 0;
		const l = creerLimiteur({ maintenant: () => t });
		for (let i = 0; i < 30; i++) expect(l.essayer('1.1.1.1')).toBe(true);
		expect(l.essayer('1.1.1.1')).toBe(false);
		expect(l.essayer('2.2.2.2')).toBe(true);
	});
	it('la fenêtre glisse : une heure plus tard, on repart', () => {
		let t = 0;
		const l = creerLimiteur({ max: 2, maintenant: () => t });
		l.essayer('a');
		t = 30 * 60_000;
		l.essayer('a');
		expect(l.essayer('a')).toBe(false);
		t = 61 * 60_000; // le premier est sorti, pas le second
		expect(l.essayer('a')).toBe(true);
		expect(l.essayer('a')).toBe(false);
	});
	it('peut : dit si un message passerait, sans le compter', () => {
		const l = creerLimiteur({ max: 1, maintenant: () => 0 });
		expect(l.peut('a')).toBe(true);
		expect(l.peut('a')).toBe(true);
		expect(l.essayer('a')).toBe(true);
		expect(l.peut('a')).toBe(false);
	});
	it('essayerTous : un refus de l’un ne compte le message chez aucun', () => {
		const appareil = creerLimiteur({ max: 1, maintenant: () => 0 });
		const adresse = creerLimiteur({ max: 3, maintenant: () => 0 });
		expect(essayerTous([adresse, 'ip'], [appareil, 'A'])).toBe(true);
		// A a atteint sa limite : ses refus n'entament pas le plafond de l'adresse
		for (let i = 0; i < 10; i++) expect(essayerTous([adresse, 'ip'], [appareil, 'A'])).toBe(false);
		expect(essayerTous([adresse, 'ip'], [appareil, 'B'])).toBe(true);
		expect(essayerTous([adresse, 'ip'], [appareil, 'C'])).toBe(true);
		expect(essayerTous([adresse, 'ip'], [appareil, 'D'])).toBe(false);
		expect(appareil.peut('D')).toBe(true);
	});
});
