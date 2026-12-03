import { describe, expect, it } from 'vitest';
import { canSee } from './visibility';

describe('canSee', () => {
	it('cache tout à un visiteur sans session', () => {
		expect(canSee({ living: true }, null)).toBe(false);
		expect(canSee({ living: false }, null)).toBe(false);
	});

	it('montre vivants et défunts à tout membre connecté', () => {
		for (const role of ['admin', 'editeur', 'contributeur', 'lecteur'] as const) {
			expect(canSee({ living: true }, { role })).toBe(true);
			expect(canSee({ living: false }, { role })).toBe(true);
		}
	});
});
