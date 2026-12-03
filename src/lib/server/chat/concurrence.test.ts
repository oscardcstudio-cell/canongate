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
});
