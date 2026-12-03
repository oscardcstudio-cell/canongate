/** Qui peut voir qui. Tout le site est privé : il faut une session. */
export type Role = 'admin' | 'editeur' | 'contributeur' | 'lecteur';

export function canSee(_person: { living: boolean }, viewer: { role: Role } | null): boolean {
	return viewer !== null;
}
