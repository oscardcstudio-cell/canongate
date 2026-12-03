import { and, asc, like } from 'drizzle-orm';
import type { Db } from '../db/client';
import { persons } from '../db/schema';

export type PersonRow = typeof persons.$inferSelect;

/**
 * Normalisation des noms pour la recherche : minuscules, sans accents,
 * lettres doublées réduites (Canongette = Canongéte), « s » final de chaque
 * mot optionnel (Canongettes = Canongette). Même fonction à l'écriture
 * (colonne `search_key`) et à la lecture (requête).
 */
export function normalizeName(input: string): string {
	return input
		.normalize('NFD')
		.replace(/\p{M}/gu, '')
		.toLowerCase()
		.split(/\s+/)
		.filter(Boolean)
		.map((w) => {
			const collapsed = w.replace(/(\p{L})\1+/gu, '$1');
			return collapsed.length > 1 && collapsed.endsWith('s') ? collapsed.slice(0, -1) : collapsed;
		})
		.join(' ');
}

/** Clé de recherche d'une personne : prénom, nom et variantes de nom. */
export function personSearchKey(p: {
	given: string;
	surname: string;
	nameVariants?: string[] | null;
}): string {
	return normalizeName([p.given, p.surname, ...(p.nameVariants ?? [])].join(' '));
}

const escapeLike = (s: string) => s.replace(/[\\%_]/g, '\\$&');

/** Personnes dont la clé contient chaque mot de la requête (ordre indifférent). */
export async function searchPersons(db: Db, q: string): Promise<PersonRow[]> {
	const words = normalizeName(q).split(' ').filter(Boolean);
	if (words.length === 0) return [];
	return db
		.select()
		.from(persons)
		.where(and(...words.map((w) => like(persons.searchKey, `%${escapeLike(w)}%`))))
		.orderBy(asc(persons.surname), asc(persons.given));
}
