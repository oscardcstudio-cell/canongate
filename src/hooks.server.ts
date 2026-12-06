import type { Handle } from '@sveltejs/kit/hooks';
import { isValidSession, SESSION_COOKIE } from './lib/server/auth/session';
import { bearerValide } from './lib/server/depot/acces';
import { estRouteTus, serveurTus } from './lib/server/depot/tus';
import { avertirChatFaux } from './lib/server/chat/securite';

avertirChatFaux();

/** Pages ouvertes même porte fermée : la porte, la sonde de santé, robots.txt. */
const PUBLIC = new Set(['/connexion', '/health', '/robots.txt']);

const nonAutorise = (extra?: HeadersInit) =>
	Response.json({ erreur: 'non_autorise' }, { status: 401, headers: { 'x-robots-tag': 'noindex', ...extra } });

export const handle: Handle = async ({ event, resolve }) => {
	const { pathname } = event.url;

	// SvelteKit route sur le chemin décodé : on teste la même chose (et sans casse), jamais l'écriture brute.
	let decode: string;
	try {
		decode = decodeURI(pathname).toLowerCase();
	} catch {
		return new Response(null, { status: 400, headers: { 'x-robots-tag': 'noindex' } });
	}

	// Les envois tus ne servent qu'à déposer : jamais relire ni effacer un fichier d'un autre (pas d'hébergeur anonyme).
	if (estRouteTus(decode) && (event.request.method === 'GET' || event.request.method === 'DELETE'))
		return new Response(null, { status: 405, headers: { allow: 'OPTIONS, POST, HEAD, PATCH', 'x-robots-tag': 'noindex' } });

	// La boîte de réception d'Oscar : pas de cookie, un jeton (les handlers le re-vérifient).
	if (decode.startsWith('/api/inbox') || decode.startsWith('/api/import')) {
		if (!bearerValide(event.request.headers.get('authorization'), process.env.CANON_ADMIN_TOKEN)) return nonAutorise();
		const response = await resolve(event);
		response.headers.set('x-robots-tag', 'noindex');
		return response;
	}

	// Site ouvert (choix d'Oscar) : la porte ne se ferme que si CANON_ACCESS_CODE est défini.
	const porte = !!process.env.CANON_ACCESS_CODE;
	const valid = !porte || isValidSession(event.cookies.get(SESSION_COOKIE), process.env.CANON_SESSION_SECRET);
	if (valid) event.locals.session = { role: 'lecteur' };

	if (!valid && !PUBLIC.has(pathname)) {
		// Une API répond 401 ; une page renvoie à la porte.
		if (pathname.startsWith('/api/')) return nonAutorise();
		const back = pathname + event.url.search;
		const to = back === '/' ? '/connexion' : `/connexion?retour=${encodeURIComponent(back)}`;
		return new Response(null, { status: 303, headers: { location: to, 'x-robots-tag': 'noindex' } });
	}

	// Envois de fichiers (tus) : après le contrôle de session.
	if (estRouteTus(pathname)) {
		const response = await serveurTus().handleWeb(event.request);
		response.headers.set('x-robots-tag', 'noindex');
		return response;
	}

	const response = await resolve(event);
	response.headers.set('x-robots-tag', 'noindex');
	return response;
};
