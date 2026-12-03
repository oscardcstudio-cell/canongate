import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getDb } from '../../../lib/server/db/client';
import { loadPlace } from '../../../lib/server/archive/fiches';

export const load: PageServerLoad = async ({ params }) => {
	const fiche = await loadPlace(await getDb(), params.id);
	if (!fiche) error(404, 'Lieu introuvable');
	return { fiche };
};
