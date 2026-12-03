import type { Cookies } from '@sveltejs/kit';
import { appareilValide, COOKIE_APPAREIL } from './api';
import { randomBytes } from 'node:crypto';

/** Identifiant d'appareil du visiteur : le cookie `canon_appareil`, posé (HttpOnly, SameSite=Lax, un an) s'il manque. */
export function appareilDe(cookies: Cookies, https: boolean): string {
	const v = cookies.get(COOKIE_APPAREIL);
	if (appareilValide(v)) return v;
	const id = randomBytes(16).toString('hex');
	cookies.set(COOKIE_APPAREIL, id, { path: '/', httpOnly: true, sameSite: 'lax', maxAge: 365 * 24 * 3600, secure: https });
	return id;
}
