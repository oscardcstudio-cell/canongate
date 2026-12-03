import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import type { CanonData } from './demo';

const cache = new Map<string, { mtimeMs: number; data: CanonData }>();

/**
 * Lit `maquette/data.js` (qui pose `window.CANON_DATA`) sans navigateur.
 * Chemin : `CANON_DATA_PATH`, sinon `maquette/data.js` depuis le dossier de lancement
 * (la racine du dépôt en test, en dev et sur le serveur).
 * Le résultat est gardé en mémoire tant que la date de modification du fichier ne change pas.
 */
export function loadCanonData(
	path = process.env.CANON_DATA_PATH ?? join(process.cwd(), 'maquette', 'data.js')
): CanonData {
	const { mtimeMs } = statSync(path);
	const hit = cache.get(path);
	if (hit && hit.mtimeMs === mtimeMs) return structuredClone(hit.data);
	const win: { CANON_DATA?: CanonData } = {};
	new Function('window', readFileSync(path, 'utf8'))(win);
	if (!win.CANON_DATA) throw new Error(`${path} ne définit pas window.CANON_DATA`);
	cache.set(path, { mtimeMs, data: win.CANON_DATA });
	return structuredClone(win.CANON_DATA);
}
