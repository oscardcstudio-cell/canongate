import { error } from '@sveltejs/kit';
import { eq } from 'drizzle-orm';
import type { RequestHandler } from './$types';
import { masquageActif, voitTout } from '../../../../lib/domain/visibility';
import { exportCanonData } from '../../../../lib/server/archive/canon-data';
import { getDb } from '../../../../lib/server/db/client';
import { documents } from '../../../../lib/server/db/schema';
import { docsDir, serveDocumentFile } from '../../../../lib/server/documents/fichier';

/**
 * Le fichier d'un document validé, affiché dans la page (`inline`). Un document absent, pas encore validé,
 * dont le fichier manque ou dont la clé sort du dossier : 404, sans dire lequel.
 */
export const GET: RequestHandler = async ({ params, locals }) => {
	const db = await getDb();
	const [doc] = await db
		.select({ storageKey: documents.storageKey, status: documents.status })
		.from(documents)
		.where(eq(documents.id, params.id))
		.limit(1);
	// `status` d'un document : valide, a_valider, manquant (le type de la colonne ne porte que les statuts de faits).
	if (!doc || (doc.status as string) !== 'valide') error(404, 'introuvable');
	// Masquage actif : le fichier suit la même règle que la liste (la photo d'un vivant n'est pas servie à qui ne la voit pas).
	const viewer = locals?.session ?? null;
	if (masquageActif() && !voitTout(viewer)) {
		const visibles = (await exportCanonData(db, viewer)).documents as { id: string }[];
		if (!visibles.some((d) => d.id === params.id)) error(404, 'introuvable');
	}
	const reponse = await serveDocumentFile(docsDir(), doc.storageKey);
	if (!reponse) error(404, 'introuvable');
	return reponse;
};
