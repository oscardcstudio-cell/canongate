/** Où se trouve chaque membre de la famille à une année donnée (carte + timeline). */
export type Status = 'fait' | 'deduction' | 'non_verifie' | 'legende' | 'temoignage';

export type Residence = {
	personId: string;
	placeId: string;
	from: number;
	to: number;
	status: Status;
};

export type PersonLite = { id: string; deathYear?: number };

export type Position = { personId: string; placeId: string; status: Status };

/**
 * Pour chaque personne : la résidence au début le plus récent tel que
 * `from <= year <= to`, tant que la personne n'est pas décédée avant `year`.
 * Aux années de bascule (fin d'une résidence = début de la suivante) la
 * plus récente l'emporte. Sans résidence, une personne n'apparaît pas.
 */
export function positionsAt(
	year: number,
	residences: Residence[],
	persons: PersonLite[]
): Position[] {
	const result: Position[] = [];
	for (const person of persons) {
		if (person.deathYear !== undefined && year > person.deathYear) continue;
		let best: Residence | undefined;
		for (const r of residences) {
			if (r.personId !== person.id || year < r.from || year > r.to) continue;
			if (!best || r.from > best.from) best = r;
		}
		if (best) result.push({ personId: person.id, placeId: best.placeId, status: best.status });
	}
	return result;
}
