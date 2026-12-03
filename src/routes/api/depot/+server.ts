import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { creerDepot, DepotError } from '../../../lib/server/depot/store';

/** Valide un dépôt : le client a déjà envoyé ses fichiers par tus et donne leurs identifiants. */
export const POST: RequestHandler = async ({ request, locals }) => {
	if (!locals.session) return json({ erreur: 'non_autorise' }, { status: 401 });
	let corps: any;
	try {
		corps = await request.json();
	} catch {
		return json({ erreur: 'corps_invalide' }, { status: 400 });
	}
	try {
		const depot = await creerDepot({
			cle: corps?.cle === undefined ? undefined : String(corps.cle),
			nom: String(corps?.nom ?? ''),
			note: String(corps?.note ?? ''),
			fichiers: Array.isArray(corps?.fichiers)
				? corps.fichiers.map((f: any) => ({
						uploadId: String(f?.uploadId ?? ''),
						nomFichier: String(f?.nomFichier ?? ''),
						taille: Number(f?.taille) || 0,
						type: String(f?.type ?? '')
					}))
				: [],
			lien: corps?.lien ? { table: corps.lien.table, id: String(corps.lien.id ?? '') } : undefined
		});
		return json({ id: depot.id }, { status: 201 });
	} catch (e) {
		if (e instanceof DepotError) return json({ erreur: e.code }, { status: 400 });
		throw e;
	}
};
