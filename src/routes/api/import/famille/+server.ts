import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { exigerAdmin } from '../../../../lib/server/depot/acces';
import { getDb } from '../../../../lib/server/db/client';
import { FamilleError, importFamille, lireFamille } from '../../../../lib/server/import/famille';

const TAILLE_MAX = 1_000_000;

/** Import privé des vivants (data/private/famille.json, voir scripts/import-prive.mjs). Jeton CANON_ADMIN_TOKEN. */
export const POST: RequestHandler = async ({ request }) => {
	const non = exigerAdmin(request);
	if (non) return non;
	const annonce = Number(request.headers.get('content-length') ?? 0);
	if (annonce > TAILLE_MAX) return json({ erreur: 'trop_gros' }, { status: 413 });
	const texte = await request.text();
	if (texte.length > TAILLE_MAX) return json({ erreur: 'trop_gros' }, { status: 413 });
	let corps: unknown;
	try {
		corps = JSON.parse(texte);
	} catch {
		return json({ erreur: 'json_invalide' }, { status: 400 });
	}
	try {
		return json(await importFamille(await getDb(), lireFamille(corps)), { headers: { 'cache-control': 'no-store' } });
	} catch (e) {
		if (e instanceof FamilleError) return json({ erreur: 'invalide', detail: e.message }, { status: 422 });
		console.error('/api/import/famille : échec', e);
		return json({ erreur: 'indisponible' }, { status: 500 });
	}
};
