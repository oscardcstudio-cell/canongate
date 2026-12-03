import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { exigerAdmin } from '../../../lib/server/depot/acces';
import { listerDepots, type Depot } from '../../../lib/server/depot/store';

/** Les dépôts reçus (accès par jeton, voir hooks.server.ts) ; `?statut=nouveau` filtre. */
export const GET: RequestHandler = async ({ url, request }) => {
	const non = exigerAdmin(request);
	if (non) return non;
	const s = url.searchParams.get('statut');
	const statut = s === 'nouveau' || s === 'telecharge' || s === 'traite' ? (s as Depot['statut']) : undefined;
	return json(await listerDepots(statut));
};
