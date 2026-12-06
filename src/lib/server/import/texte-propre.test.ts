import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Un caractère de contrôle dans les textes lus par la famille est invisible à l'écran et mange la
// ponctuation (le 4 décembre 2026, 51 deux-points de recits.js étaient devenus U+0001, sans doute un
// remplacement Python « \1 » sans chaîne brute). Ce test bloque le retour du problème.
describe('textes de la maquette', () => {
	for (const f of ['maquette/recits.js', 'maquette/data.js'])
		it(`${f} ne contient aucun caractère de contrôle`, () => {
			const t = readFileSync(f, 'utf8');
			// eslint-disable-next-line no-control-regex
			const bad = [...t.matchAll(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g)].map(
				(m) => t.slice(Math.max(0, m.index! - 30), m.index! + 5)
			);
			expect(bad).toEqual([]);
		});
});
