import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { getDb } from '../../../lib/server/db/client';
import { loadPerson } from '../../../lib/server/archive/fiches';
import { canSee } from '../../../lib/domain/visibility';

export const load: PageServerLoad = async ({ params, locals }) => {
	const fiche = await loadPerson(await getDb(), params.id, locals.session ?? null);
	if (!fiche || !canSee(fiche, locals.session ?? null)) error(404, 'Personne introuvable');
	return { fiche };
};
