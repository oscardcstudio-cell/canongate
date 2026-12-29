import { describe, expect, it } from 'vitest';
import { canonData } from '../../../../tests/fixtures/canon-data';

type Etape = { personne?: string; lieu?: string; source?: string; texte: string };
const d = canonData as unknown as {
	sources: Record<string, unknown>;
	persons: { id: string; parents: string[]; parentStatut?: string; vivant?: boolean }[];
	places: { id: string }[];
	objets: { id: string; personnes: string[]; lieux: string[]; sources: string[]; parcours: Etape[] }[];
	preuves: Record<string, { source: string; texte: string }>;
	homonymes: { id: string; raison: string; sources: string[] }[];
};
const personnes = new Map(d.persons.map((p) => [p.id, p]));
const lieux = new Set(d.places.map((l) => l.id));

describe('data.js : objets, preuves et mêmes noms', () => {
	it('chaque objet a une source et ne vise que des fiches qui existent, jamais un vivant', () => {
		for (const o of d.objets) {
			expect(o.sources.length, o.id).toBeGreaterThan(0);
			for (const s of [...o.sources, ...o.parcours.map((m) => m.source!)]) expect(d.sources[s], `${o.id} : ${s}`).toBeTruthy();
			for (const p of [...o.personnes, ...o.parcours.flatMap((m) => m.personne ?? [])]) {
				expect(personnes.has(p), `${o.id} : ${p}`).toBe(true);
				expect(personnes.get(p)!.vivant, `${o.id} : ${p}`).not.toBe(true);
			}
			for (const l of [...o.lieux, ...o.parcours.flatMap((m) => m.lieu ?? [])]) expect(lieux.has(l), `${o.id} : ${l}`).toBe(true);
		}
	});

	it('une preuve ne vaut que pour une personne qui a des parents, avec une source', () => {
		for (const [id, k] of Object.entries(d.preuves)) {
			expect(personnes.get(id)?.parents.length, id).toBeGreaterThan(0);
			expect(d.sources[k.source], id).toBeTruthy();
		}
	});

	it('chaque « même nom » a une source', () => {
		for (const h of d.homonymes) for (const s of h.sources) expect(d.sources[s], h.id).toBeTruthy();
	});
});
