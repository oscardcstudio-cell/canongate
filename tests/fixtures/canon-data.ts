import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { CanonData } from '../../src/lib/server/import/demo';
import type { PersonLite, Residence } from '../../src/lib/domain/positions';

/** Charge `maquette/data.js` (qui pose `window.CANON_DATA`) sans navigateur. */
function loadCanonData(): CanonData {
	const path = fileURLToPath(new URL('../../maquette/data.js', import.meta.url));
	const win: { CANON_DATA?: CanonData } = {};
	new Function('window', readFileSync(path, 'utf8'))(win);
	if (!win.CANON_DATA) throw new Error('maquette/data.js ne définit pas window.CANON_DATA');
	return win.CANON_DATA;
}

/** Jeu de démo complet, tel que lu dans `maquette/data.js`. */
export const canonData: CanonData = loadCanonData();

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
