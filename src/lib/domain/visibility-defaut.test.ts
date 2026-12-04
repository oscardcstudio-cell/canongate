import { afterEach, describe, expect, it } from 'vitest';
import { presentPerson, titreEvenementVisible } from './visibility';

describe('visibilité par défaut (décision d’Oscar : tout le monde voit tout)', () => {
	afterEach(() => { process.env.CANON_MASQUER_VIVANTS = '1'; });
	it('sans CANON_MASQUER_VIVANTS, un vivant garde son nom complet', () => {
		delete process.env.CANON_MASQUER_VIVANTS;
		const r = presentPerson({ given: 'Léa', surname: 'Dupont', living: true }, null);
		expect(r).toEqual({ name: 'Léa Dupont', given: 'Léa', surname: 'Dupont', masquee: false });
		expect(titreEvenementVisible({ kind: 'naissance', title: 'Naissance de Léa Dupont' }, [{ living: true }], null)).toEqual({ title: 'Naissance de Léa Dupont', masque: false });
	});
	it('avec CANON_MASQUER_VIVANTS=1, prénom seul', () => {
		process.env.CANON_MASQUER_VIVANTS = '1';
		expect(presentPerson({ given: 'Léa', surname: 'Dupont', living: true }, null).name).toBe('Léa');
	});
});
