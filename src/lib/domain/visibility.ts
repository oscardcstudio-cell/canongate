/** Qui peut voir qui. Le site est ouvert : sans session de rôle admin ou éditeur, un vivant n'a que son prénom. */
export type Role = 'admin' | 'editeur' | 'contributeur' | 'lecteur';
export type Viewer = { role: Role } | null | undefined;

export function canSee(_person: { living: boolean }, viewer: { role: Role } | null): boolean {
	return viewer !== null;
}

/** Seuls les rôles admin et éditeur voient les données complètes des vivants. */
export const voitTout = (viewer: Viewer): boolean => viewer?.role === 'admin' || viewer?.role === 'editeur';

/** Un vivant est masqué pour tout visiteur qui ne voit pas tout. */
export const estMasquee = (person: { living: boolean }, viewer: Viewer): boolean => person.living && !voitTout(viewer);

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
