import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { CanonData } from './demo';

/**
 * Lit `maquette/data.js` (qui pose `window.CANON_DATA`) sans navigateur.
 * Chemin : `CANON_DATA_PATH`, sinon `maquette/data.js` depuis le dossier de lancement
 * (la racine du dépôt en test, en dev et sur le serveur).
 */
export function loadCanonData(
	path = process.env.CANON_DATA_PATH ?? join(process.cwd(), 'maquette', 'data.js')
): CanonData {
	const win: { CANON_DATA?: CanonData } = {};
	new Function('window', readFileSync(path, 'utf8'))(win);
	if (!win.CANON_DATA) throw new Error(`${path} ne définit pas window.CANON_DATA`);
	return win.CANON_DATA;
}
