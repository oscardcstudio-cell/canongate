import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { PersonLite, Residence, Status } from '../../src/lib/domain/positions';

type RawPerson = { id: string; deces?: { annee?: number } | null };
type RawResidence = { personne: string; lieu: string; de: number; a: number; statut?: Status };
type CanonData = { persons: RawPerson[]; residences: RawResidence[] };

/** Charge `maquette/data.js` (qui pose `window.CANON_DATA`) sans navigateur. */
function loadCanonData(): CanonData {
	const path = fileURLToPath(new URL('../../maquette/data.js', import.meta.url));
	const win: { CANON_DATA?: CanonData } = {};
	new Function('window', readFileSync(path, 'utf8'))(win);
	if (!win.CANON_DATA) throw new Error('maquette/data.js ne définit pas window.CANON_DATA');
	return win.CANON_DATA;
}

const raw = loadCanonData();

export const persons: PersonLite[] = raw.persons.map((p) => ({
	id: p.id,
	deathYear: p.deces?.annee
}));

export const residences: Residence[] = raw.residences.map((r) => ({
	personId: r.personne,
	placeId: r.lieu,
	from: r.de,
	to: r.a,
	status: r.statut ?? 'fait'
}));
