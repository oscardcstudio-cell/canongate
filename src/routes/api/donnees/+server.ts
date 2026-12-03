import { getDb } from '../../../lib/server/db/client';
import { exportCanonData } from '../../../lib/server/archive/canon-data';
import type { RequestHandler } from './$types';

/** La base au format de `window.CANON_DATA` : ce que la maquette affiche. Jamais mis en cache. */
export const GET: RequestHandler = async ({ locals }) => {
	try {
		const data = await exportCanonData(await getDb(), locals.session ?? null);
		return Response.json(data, { headers: { 'cache-control': 'no-store' } });
	} catch (e) {
		console.error('/api/donnees : lecture impossible', e);
		return Response.json({ erreur: 'indisponible' }, { status: 503, headers: { 'cache-control': 'no-store' } });
	}
};
