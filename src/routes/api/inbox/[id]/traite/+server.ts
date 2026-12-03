import { GET as fichierGet } from '../[fichier]/+server';
import { error, json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { exigerAdmin } from '../../../../../lib/server/depot/acces';
import { DepotError, idDepotValide, marquer, type Depot } from '../../../../../lib/server/depot/store';

/** Change le statut d'un dépôt : `{ "statut": "telecharge" | "traite" }`, « traite » par défaut. */
export const POST: RequestHandler = async ({ params, request }) => {
	const non = exigerAdmin(request);
	if (non) return non;
	if (!idDepotValide(params.id)) error(400, 'chemin_invalide');
	let statut: Depot['statut'] = 'traite';
	try {
		const corps = await request.json();
		if (corps?.statut) statut = corps.statut;
	} catch {
		/* corps vide : « traite » */
	}
	try {
		await marquer(params.id, statut);
	} catch (e) {
		if (e instanceof DepotError) error(e.code === 'depot_introuvable' ? 404 : 400, e.code);
		throw e;
	}
	return json({ id: params.id, statut });
};

/** Un fichier déposé peut s'appeler « traite » : la route statique ne doit pas le cacher. */
export const GET: RequestHandler = (event) =>
	fichierGet({ ...event, params: { id: event.params.id, fichier: 'traite' } } as unknown as Parameters<typeof fichierGet>[0]);
