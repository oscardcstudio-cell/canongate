import type { Handle } from '@sveltejs/kit/hooks';
import { isValidSession, SESSION_COOKIE } from './lib/server/auth/session';

/** Pages ouvertes sans session : la porte et la sonde de santé. */
const PUBLIC = new Set(['/connexion', '/health']);

export const handle: Handle = async ({ event, resolve }) => {
	const valid = isValidSession(event.cookies.get(SESSION_COOKIE), process.env.CANON_SESSION_SECRET);
	if (valid) event.locals.session = { role: 'lecteur' };

	if (!valid && !PUBLIC.has(event.url.pathname)) {
		const back = event.url.pathname + event.url.search;
		const to = back === '/' ? '/connexion' : `/connexion?retour=${encodeURIComponent(back)}`;
		return new Response(null, { status: 303, headers: { location: to, 'x-robots-tag': 'noindex' } });
	}

	const response = await resolve(event);
	response.headers.set('x-robots-tag', 'noindex');
	return response;
};
