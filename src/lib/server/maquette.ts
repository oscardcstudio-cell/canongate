import { readFile, stat } from 'node:fs/promises';
import { extname, join, resolve, sep } from 'node:path';

const TYPES: Record<string, string> = {
	'.html': 'text/html; charset=utf-8',
	'.js': 'text/javascript; charset=utf-8',
	'.css': 'text/css; charset=utf-8',
	'.json': 'application/json; charset=utf-8',
	'.png': 'image/png',
	'.jpg': 'image/jpeg',
	'.jpeg': 'image/jpeg',
	'.svg': 'image/svg+xml',
	'.webp': 'image/webp'
};

export const maquetteDir = () => resolve(process.env.CANON_MAQUETTE_DIR ?? join(process.cwd(), 'maquette'));

/**
 * Chemin sûr d'un fichier de la maquette, ou un code d'erreur.
 * `path` est le chemin déjà décodé par SvelteKit : on refuse `..`, `\`, l'octet nul, et tout ce qui sortirait du dossier.
 */
export function resolveMaquettePath(root: string, path: string): { file: string } | { status: 400 } {
	const segments = path.split('/');
	if (path.includes(String.fromCharCode(92)) || path.includes(String.fromCharCode(0)) || segments.some((s) => s === '..')) return { status: 400 };
	const base = resolve(root);
	const file = resolve(base, ...segments.filter((s) => s && s !== '.'));
	if (file !== base && !file.startsWith(base + sep)) return { status: 400 };
	return { file };
}

/** Sert un fichier de la maquette (`index.html` pour un dossier). */
export async function serveMaquette(path: string): Promise<Response> {
	const r = resolveMaquettePath(maquetteDir(), path);
	if ('status' in r) return new Response('Chemin refusé', { status: r.status });
	let file = r.file;
	try {
		if ((await stat(file)).isDirectory()) file = join(file, 'index.html');
		const body = await readFile(file);
		return new Response(new Uint8Array(body), {
			headers: {
				'content-type': TYPES[extname(file).toLowerCase()] ?? 'application/octet-stream',
				'cache-control': 'no-cache'
			}
		});
	} catch {
		return new Response('Introuvable', { status: 404 });
	}
}
