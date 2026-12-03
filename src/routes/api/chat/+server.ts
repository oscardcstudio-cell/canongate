import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '../../../lib/server/db/client';
import { lireCorps, traiterChat } from '../../../lib/server/chat/api';

export const POST: RequestHandler = async ({ request, locals, getClientAddress }) => {
	if (!locals.session) return json({ erreur: 'non_autorise' }, { status: 401 });
	const lu = await lireCorps(request);
	if ('reponse' in lu) return lu.reponse;
	return traiterChat({ corps: lu.corps, ip: getClientAddress(), db: await getDb(), signal: request.signal });
};
