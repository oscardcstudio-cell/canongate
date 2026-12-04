/** Qui peut voir qui. Le site est ouvert ; par décision d'Oscar, tout le monde voit tout (masquage des vivants désactivable par variable). */
export type Role = 'admin' | 'editeur' | 'contributeur' | 'lecteur';
export type Viewer = { role: Role } | null | undefined;

export function canSee(_person: { living: boolean }, viewer: { role: Role } | null): boolean {
	return viewer !== null;
}

/** Seuls les rôles admin et éditeur voient les données complètes des vivants. */
export const voitTout = (viewer: Viewer): boolean => viewer?.role === 'admin' || viewer?.role === 'editeur';

/**
 * Décision d'Oscar (2026-12-04) : vivants et morts s'affichent avec toutes leurs informations.
 * Le masquage des vivants (prénom seul) ne s'active que si CANON_MASQUER_VIVANTS=1.
 */
export const masquageActif = (): boolean => (globalThis as { process?: { env?: Record<string, string | undefined> } }).process?.env?.CANON_MASQUER_VIVANTS === '1';

/** Un vivant est masqué pour tout visiteur qui ne voit pas tout, seulement si le masquage est actif. */
export const estMasquee = (person: { living: boolean }, viewer: Viewer): boolean => masquageActif() && person.living && !voitTout(viewer);

/**
 * Ce qu'on montre d'une personne : nom complet, ou le prénom seul pour un vivant (ni nom de famille, ni dates,
 * ni résidences, ni lieux, ni événements : `masquee` dit au lecteur du domaine de tout retirer).
 */
export function presentPerson(
	person: { given: string; surname: string; living: boolean },
	viewer: Viewer
): { name: string; given: string; surname: string; masquee: boolean } {
	const masquee = estMasquee(person, viewer);
	const surname = masquee ? '' : person.surname;
	return { name: `${person.given} ${surname}`.trim(), given: person.given, surname, masquee };
}

const LIBELLE_GENERIQUE: Record<string, string> = {
	naissance: 'Une naissance',
	deces: 'Un décès',
	mariage: 'Un mariage'
};

/**
 * Titre d'un événement tel qu'on peut l'afficher : si l'un des participants est un vivant que le visiteur
 * ne peut pas voir en entier, le titre (qui le nomme) est remplacé par un libellé générique selon le genre,
 * et `masque` dit de retirer aussi la date et le lieu.
 */
export function titreEvenementVisible(
	event: { kind: string; title: string },
	participants: { living: boolean }[],
	viewer: Viewer
): { title: string; masque: boolean } {
	const masque = participants.some((p) => estMasquee(p, viewer));
	return masque ? { title: LIBELLE_GENERIQUE[event.kind] ?? 'Un événement', masque } : { title: event.title, masque };
}
