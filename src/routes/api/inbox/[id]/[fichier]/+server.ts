import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { Readable } from 'node:stream';
import { error } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { exigerAdmin } from '../../../../../lib/server/depot/acces';
import { cheminFichier, DepotError, lireDepot } from '../../../../../lib/server/depot/store';

/** Un fichier d'un dépôt, en flux. Seuls les fichiers listés dans depot.json sont servis. */
export const GET: RequestHandler = async ({ params, request }) => {
	const non = exigerAdmin(request);
	if (non) return non;
	try {
		const chemin = await cheminFichier(params.id, params.fichier);
		const d = await lireDepot(params.id);
		const f = d?.fichiers.find((x) => x.nomFichier === params.fichier);
		const { size } = await stat(chemin);
		return new Response(Readable.toWeb(createReadStream(chemin)) as ReadableStream, {
			headers: {
				'content-type': f?.type || 'application/octet-stream',
				'content-length': String(size),
				'content-disposition': `attachment; filename*=UTF-8''${encodeURIComponent(params.fichier)}`
			}
		});
	} catch (e) {
		if (e instanceof DepotError) error(e.code === 'chemin_invalide' ? 400 : 404, e.code);
		throw e;
	}
};
