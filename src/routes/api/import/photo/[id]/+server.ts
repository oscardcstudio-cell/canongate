import { mkdir, rename, rm, writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join } from 'node:path';
import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { getDb } from '../../../../../lib/server/db/client';
import { exigerAdmin } from '../../../../../lib/server/depot/acces';
import { docsDir } from '../../../../../lib/server/documents/fichier';
import { nettoyerPhoto } from '../../../../../lib/server/documents/photo';
import { clePhoto, ID, retirerPhoto } from '../../../../../lib/server/import/famille';

/** Sous BODY_SIZE_LIMIT (16 Mo en production). */
const TAILLE_MAX = 15 * 1024 * 1024;

/** Range le fichier d'une photo (corps = l'image). Sa fiche vient ensuite par /api/import/famille (`photos`). Jeton CANON_ADMIN_TOKEN. */
export const PUT: RequestHandler = async ({ request, params }) => {
	const non = exigerAdmin(request);
	if (non) return non;
	if (!ID.test(params.id)) return json({ erreur: 'id_invalide' }, { status: 400 });
	if (Number(request.headers.get('content-length') ?? 0) > TAILLE_MAX) return json({ erreur: 'trop_gros' }, { status: 413 });
	const brut = Buffer.from(await request.arrayBuffer());
	if (brut.length > TAILLE_MAX) return json({ erreur: 'trop_gros' }, { status: 413 });
	const photo = nettoyerPhoto(brut);
	if (!photo) return json({ erreur: 'image_illisible', detail: 'JPEG ou PNG attendu' }, { status: 415 });
	const cible = join(docsDir(), clePhoto(params.id, photo.ext));
	await mkdir(join(cible, '..'), { recursive: true });
	const temp = `${cible}.${randomUUID()}.tmp`;
	await writeFile(temp, photo.octets);
	await rename(temp, cible);
	return json({ ext: photo.ext }, { headers: { 'cache-control': 'no-store' } });
};

/** Retire une photo du site : sa fiche, ses liens et son fichier. Rejouable. */
export const DELETE: RequestHandler = async ({ request, params }) => {
	const non = exigerAdmin(request);
	if (non) return non;
	if (!ID.test(params.id)) return json({ erreur: 'id_invalide' }, { status: 400 });
	const retiree = await retirerPhoto(await getDb(), params.id);
	for (const ext of ['jpg', 'png'] as const) await rm(join(docsDir(), clePhoto(params.id, ext)), { force: true });
	return json({ retiree }, { headers: { 'cache-control': 'no-store' } });
};
