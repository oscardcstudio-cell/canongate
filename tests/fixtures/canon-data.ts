import { fileURLToPath } from 'node:url';
import { loadCanonData } from '../../src/lib/server/import/load-canon-data';
import type { CanonData } from '../../src/lib/server/import/demo';
import type { PersonLite, Residence } from '../../src/lib/domain/positions';

/** Jeu de démo complet, tel que lu dans `maquette/data.js`. */
export const canonData: CanonData =
	loadCanonData(fileURLToPath(new URL('../../maquette/data.js', import.meta.url)));

export const persons: PersonLite[] = canonData.persons.map((p) => ({
	id: p.id,
	deathYear: p.deces?.annee
}));

export const residences: Residence[] = canonData.residences.map((r) => ({
	personId: r.personne,
	placeId: r.lieu,
	from: r.de,
	to: r.a,
	status: r.statut ?? 'fait'
}));
