// Garde-fou du dépôt public : rien de privé ne doit être versionné.
// Échoue (code 1) si un fichier suivi par git est sous data/private/ ou uploads/,
// ou contient un nom de la liste CANON_PRIVATE_NAMES (séparée par des virgules, sans casse).
// Sans liste, seuls les chemins sont contrôlés. Usage : node scripts/check-public.mjs [dossier]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { extname, join, resolve } from 'node:path';

const BINAIRES = new Set(['.png', '.jpg', '.jpeg', '.webp', '.gif', '.pdf', '.woff2']);
const CHEMINS_INTERDITS = ['data/private/', 'uploads/'];

export function verifier(racine, noms = process.env.CANON_PRIVATE_NAMES ?? '') {
	const liste = noms
		.split(',')
		.map((n) => n.trim().toLowerCase())
		.filter(Boolean);
	const fichiers = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-z'], {
		cwd: racine,
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024
	})
		.split('\0')
		.filter(Boolean);
	const erreurs = [];
	for (const f of fichiers) {
		if (CHEMINS_INTERDITS.some((p) => f.startsWith(p))) {
			erreurs.push(`${f} : ce dossier ne doit jamais être versionné (données privées).`);
			continue;
		}
		if (!liste.length || BINAIRES.has(extname(f).toLowerCase())) continue;
		let texte;
		try {
			texte = readFileSync(join(racine, f), 'utf8').toLowerCase();
		} catch {
			continue; // fichier supprimé du disque mais encore suivi
		}
		if (liste.some((n) => texte.includes(n))) erreurs.push(`${f} : contient un nom de la liste privée.`);
	}
	return erreurs;
}

if (process.argv[1]?.endsWith('check-public.mjs')) {
	const erreurs = verifier(resolve(process.argv[2] ?? process.cwd()));
	if (erreurs.length) {
		console.error('Dépôt public : fichiers à retirer avant de publier.\n' + erreurs.map((e) => `  - ${e}`).join('\n'));
		process.exit(1);
	}
	console.log('Dépôt public : rien de privé dans les fichiers versionnés.');
}
