import { createReadStream } from 'node:fs';
import { stat } from 'node:fs/promises';
import { basename, extname, join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { resolveMaquettePath } from '../maquette';

/** Dossier des fichiers de documents validés (en prod : `/data/documents`, sur le volume). */
export const docsDir = () => resolve(process.env.CANON_DOCS_DIR ?? join(process.cwd(), 'data', 'private', 'documents'));

/**
 * Types affichés dans la page. Tout le reste part en téléchargement : un fichier déposé n'est jamais
 * interprété par le navigateur sur le domaine du site (HTML, SVG, scripts).
 */
const EN_LIGNE: Record<string, string> = {
	'.pdf': 'application/pdf',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.png': 'image/png',
	'.webp': 'image/webp',
	'.gif': 'image/gif',
	'.avif': 'image/avif',
	'.mp3': 'audio/mpeg',
	'.m4a': 'audio/mp4',
	'.aac': 'audio/aac',
	'.wav': 'audio/wav',
	'.ogg': 'audio/ogg',
	'.oga': 'audio/ogg',
	'.opus': 'audio/ogg',
	'.webm': 'audio/webm'
};

/**
 * Chemin sûr du fichier d'un document, ou un refus. Même garde que la maquette : pas de `..`, d'antislash
 * ni d'octet nul, et rien hors du dossier ; une clé vide (le dossier lui-même) est refusée aussi.
 */
export function resolveDocumentPath(root: string, storageKey: string): { file: string } | { status: 400 } {
	if (!storageKey) return { status: 400 };
	const r = resolveMaquettePath(root, storageKey);
	if ('status' in r || r.file === resolve(root)) return { status: 400 };
	return r;
}

/** Type d'un fichier que la page sait montrer, d'après son extension ; `undefined` sinon. */
export const typeEnLigne = (nom: string): string | undefined => EN_LIGNE[extname(nom).toLowerCase()];

/** Type et disposition d'un fichier servi : en ligne pour les types sûrs, en pièce jointe sinon. */
export function enTetesFichier(file: string, size: number): Record<string, string> {
	const type = typeEnLigne(file);
	const nom = encodeURIComponent(basename(file));
	return {
		'content-type': type ?? 'application/octet-stream',
		'content-length': String(size),
		'content-disposition': `${type ? 'inline' : 'attachment'}; filename*=UTF-8''${nom}`,
		'x-content-type-options': 'nosniff',
		'cache-control': 'private, max-age=3600'
	};
}

/** Sert le fichier d'un document ; `null` s'il n'existe pas ou n'est pas un fichier. */
export async function serveDocumentFile(root: string, storageKey: string): Promise<Response | null> {
	const r = resolveDocumentPath(root, storageKey);
	if ('status' in r) return null;
	try {
		const s = await stat(r.file);
		if (!s.isFile()) return null;
		return new Response(Readable.toWeb(createReadStream(r.file)) as ReadableStream, { headers: enTetesFichier(r.file, s.size) });
	} catch {
		return null;
	}
}
