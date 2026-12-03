import { lstat, realpath } from 'node:fs/promises';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';

const egaux = (a: string, b: string) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);

/** Vrai seulement si `fichier` est dans `dossier`, sans « .. » ni lien symbolique, chemins réels vérifiés. */
export async function dansLeDossier(dossier: string, fichier: unknown): Promise<boolean> {
	if (typeof fichier !== 'string' || !fichier || fichier.includes('\0') || !isAbsolute(fichier)) return false;
	const base = resolve(dossier);
	const cible = resolve(fichier);
	const rel = relative(base, cible);
	if (!rel || rel.startsWith('..') || isAbsolute(rel)) return false;
	try {
		let courant = base;
		for (const part of rel.split(sep)) {
			courant = join(courant, part);
			if ((await lstat(courant)).isSymbolicLink()) return false;
		}
		const reelBase = await realpath(base);
		const reel = await realpath(cible);
		return egaux(reel, join(reelBase, rel));
	} catch {
		return false;
	}
}
