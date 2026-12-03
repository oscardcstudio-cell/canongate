import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * À appeler en tête de CHAQUE handler de /api/inbox : la protection ne dépend pas de la façon
 * dont le chemin est écrit (SvelteKit route sur le chemin décodé). `null` = accès accordé.
 */
export function exigerAdmin(request: Request): Response | null {
	if (bearerValide(request.headers.get('authorization'), process.env.CANON_ADMIN_TOKEN)) return null;
	return Response.json({ erreur: 'non_autorise' }, { status: 401, headers: { 'x-robots-tag': 'noindex' } });
}

/** `Authorization: Bearer <jeton>` contre CANON_ADMIN_TOKEN, comparaison à temps constant. Jeton absent côté serveur : toujours refusé. */
export function bearerValide(header: string | null | undefined, attendu: string | undefined): boolean {
	if (!attendu || !header) return false;
	const m = /^Bearer (.+)$/.exec(header.trim());
	if (!m) return false;
	const h = (s: string) => createHash('sha256').update(s).digest();
	return timingSafeEqual(h(m[1]), h(attendu));
}
