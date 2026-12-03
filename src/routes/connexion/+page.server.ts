import { fail, redirect } from '@sveltejs/kit';
import type { Actions, PageServerLoad } from './$types';
import {
	codeMatches,
	makeSessionValue,
	SESSION_COOKIE,
	SESSION_SECONDS
} from '../../lib/server/auth/session';

/** Seulement un chemin du site : jamais une adresse extérieure. */
function safeBack(raw: string | null): string {
	return raw && raw.startsWith('/') && !raw.startsWith('//') && !raw.startsWith('/\\') ? raw : '/';
}

export const load: PageServerLoad = ({ locals, url }) => {
	if (locals.session) redirect(303, safeBack(url.searchParams.get('retour')));
	return {};
};

export const actions: Actions = {
	default: async ({ request, cookies, url }) => {
		const secret = process.env.CANON_SESSION_SECRET;
		if (!process.env.CANON_ACCESS_CODE || !secret)
			return fail(503, { message: 'L’accès n’est pas encore configuré.' });

		const form = await request.formData();
		const code = String(form.get('code') ?? '');
		if (!codeMatches(code, process.env.CANON_ACCESS_CODE))
			return fail(401, { message: 'Ce n’est pas le bon code.' });

		const local = url.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname);
		cookies.set(SESSION_COOKIE, makeSessionValue(secret), {
			path: '/',
			maxAge: SESSION_SECONDS,
			httpOnly: true,
			secure: !local,
			sameSite: 'lax'
		});
		redirect(303, safeBack(url.searchParams.get('retour')));
	}
};
