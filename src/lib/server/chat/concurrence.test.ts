import { describe, expect, it } from 'vitest';
import { creerControleur } from './concurrence';

describe('contrôleur de concurrence', () => {
	it('3 en tout, une par adresse et par conversation, libération', () => {
		const c = creerControleur(3);
		const a = c.acquerir('ip1', 'c1');
		expect(a.ok).toBe(true);
		expect(c.acquerir('ip1')).toEqual({ ok: false, raison: 'deja_en_cours' });
		expect(c.acquerir('ip2', 'c1')).toEqual({ ok: false, raison: 'deja_en_cours' });
		expect(c.acquerir('ip2', 'c2').ok).toBe(true);
		expect(c.acquerir('ip3').ok).toBe(true);
		expect(c.acquerir('ip4')).toEqual({ ok: false, raison: 'occupe' });
		if (a.ok) {
			a.liberer();
			a.liberer();
		}
		expect(c.actifs).toBe(2);
		expect(c.acquerir('ip1', 'c1').ok).toBe(true);
	});
	it('trois au plus par adresse, appareils différents', () => {
		const c = creerControleur(10, 3);
		const prises = ['a', 'b', 'c'].map((d) => c.acquerir(d, undefined, '1.1.1.1'));
		expect(prises.every((p) => p.ok)).toBe(true);
		expect(c.acquerir('d', undefined, '1.1.1.1')).toEqual({ ok: false, raison: 'occupe' });
		expect(c.acquerir('d', undefined, '2.2.2.2').ok).toBe(true);
		const p = prises[0]!;
		if (p.ok) p.liberer();
		expect(c.acquerir('e', undefined, '1.1.1.1').ok).toBe(true);
	});
});
