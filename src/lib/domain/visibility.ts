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
