import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '../../../../lib/server/db/client';
import { appareilDe } from '../../../../lib/server/chat/appareil';
import { lireCorps, traiterAnnulation } from '../../../../lib/server/chat/api';

export const POST: RequestHandler = async ({ request, locals, getClientAddress, cookies, url }) => {
	if (!locals.session) return json({ erreur: 'non_autorise' }, { status: 401 });
	const lu = await lireCorps(request);
	if ('reponse' in lu) return lu.reponse;
	return traiterAnnulation(lu.corps, await getDb(), { ip: getClientAddress(), appareil: appareilDe(cookies, url.protocol === 'https:') });
};
