import { createHmac, timingSafeEqual } from 'node:crypto';

/**
 * Cookie `canon_session`, même format que maquette-server/server.mjs pour que les
 * cookies déjà remis à la famille continuent de valoir : `<expiryEpoch>.<hexsig>`,
 * HMAC-SHA256 de l'échéance avec CANON_SESSION_SECRET.
 */
export const SESSION_COOKIE = 'canon_session';
export const SESSION_SECONDS = 90 * 24 * 3600;

const sign = (value: string, secret: string) =>
	createHmac('sha256', secret).update(value).digest('hex');

function same(a: string, b: string): boolean {
	const x = Buffer.from(a);
	const y = Buffer.from(b);
	return x.length === y.length && timingSafeEqual(x, y);
}

export function makeSessionValue(secret: string, nowSeconds = Math.floor(Date.now() / 1000)): string {
	const expiry = String(nowSeconds + SESSION_SECONDS);
	return `${expiry}.${sign(expiry, secret)}`;
}

export function isValidSession(
	value: string | undefined,
	secret: string | undefined,
	nowSeconds = Math.floor(Date.now() / 1000)
): boolean {
	if (!value || !secret) return false;
	const [expiry, sig, ...rest] = value.split('.');
	if (!expiry || !sig || rest.length > 0 || !/^\d+$/.test(expiry)) return false;
	if (Number(expiry) < nowSeconds) return false;
	return same(sign(expiry, secret), sig);
}

/** Code familial : espaces autour ignorés, majuscules indifférentes, comparaison à temps constant. */
export function codeMatches(given: string, expected: string | undefined): boolean {
	if (!expected) return false;
	return same(given.trim().toLowerCase(), expected.trim().toLowerCase());
}
