import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '../../../lib/server/db/client';
import { traiterChat } from '../../../lib/server/chat/api';

export const POST: RequestHandler = async ({ request, locals, getClientAddress }) => {
	if (!locals.session) return json({ erreur: 'non_autorise' }, { status: 401 });
	let corps: unknown;
	try {
		corps = await request.json();
	} catch {
		return json({ erreur: 'corps_invalide' }, { status: 400 });
	}
	return traiterChat({ corps, ip: getClientAddress(), db: await getDb(), signal: request.signal });
};
