import { createHash, timingSafeEqual } from 'node:crypto';

/** `Authorization: Bearer <jeton>` contre CANON_ADMIN_TOKEN, comparaison à temps constant. Jeton absent côté serveur : toujours refusé. */
export function bearerValide(header: string | null | undefined, attendu: string | undefined): boolean {
	if (!attendu || !header) return false;
	const m = /^Bearer (.+)$/.exec(header.trim());
	if (!m) return false;
	const h = (s: string) => createHash('sha256').update(s).digest();
	return timingSafeEqual(h(m[1]), h(attendu));
}
