// Garde-fou du dépôt public : rien de privé ne doit être versionné.
// Échoue (code 1) si un fichier suivi par git est sous data/private/ ou uploads/,
// ou contient un nom de la liste CANON_PRIVATE_NAMES (séparée par des virgules, sans casse).
// Sans liste, seuls les chemins sont contrôlés. Usage : node scripts/check-public.mjs [dossier]
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';

const estPrive = (segments) =>
	segments.includes('uploads') || segments.some((s, i) => s === 'data' && segments[i + 1] === 'private');
// Binaire = un octet nul dans les 8 premiers Ko.
const estBinaire = (buf) => buf.subarray(0, 8192).includes(0);

const echapper = (n) => n.replace(/[.*+?^${}()|[\]\\]/g, (c) => '\\' + c);

export function verifier(racine, noms = process.env.CANON_PRIVATE_NAMES ?? '') {
	// Mot entier : ni lettre ni chiffre juste avant ou après (un nom court ne correspond pas au milieu d'un autre mot).
	const motifs = noms
		.split(',')
		.map((n) => n.trim())
		.filter(Boolean)
		.map((n) => new RegExp(`(?<![\\p{L}\\p{N}])${echapper(n)}(?![\\p{L}\\p{N}])`, 'iu'));
	const liste = motifs;
	const fichiers = execFileSync('git', ['-c', 'core.quotepath=off', 'ls-files', '-z'], {
		cwd: racine,
		encoding: 'utf8',
		maxBuffer: 64 * 1024 * 1024
	})
		.split('\0')
		.filter(Boolean);
	const erreurs = [];
	for (const f of fichiers) {
		const bas = f.toLowerCase();
		if (estPrive(bas.split('/'))) {
			erreurs.push(`${f} : ce dossier ne doit jamais être versionné (données privées).`);
			continue;
		}
		if (!liste.length) continue;
		if (liste.some((m) => m.test(f))) {
			erreurs.push(`${f} : le nom du fichier contient un nom de la liste privée.`);
			continue;
		}
		let buf;
		try {
			buf = readFileSync(join(racine, f));
		} catch {
			continue; // fichier supprimé du disque mais encore suivi
		}
		if (estBinaire(buf)) continue;
		const texte = buf.toString('utf8');
		if (liste.some((m) => m.test(texte))) erreurs.push(`${f} : contient un nom de la liste privée.`);
	}
	return erreurs;
}

if (process.argv[1]?.endsWith('check-public.mjs')) {
	if (!(process.env.CANON_PRIVATE_NAMES ?? '').split(',').some((n) => n.trim())) {
		const msg = 'contenu non contrôlé : CANON_PRIVATE_NAMES absent (seuls les chemins sont vérifiés).';
		if (process.env.CI) {
			console.error(`Dépôt public : ${msg} En CI, la liste est obligatoire (secret CANON_PRIVATE_NAMES).`);
			process.exit(1);
		}
		console.error(`Attention, ${msg}`);
	}
	const erreurs = verifier(resolve(process.argv[2] ?? process.cwd()));
	if (erreurs.length) {
		console.error('Dépôt public : fichiers à retirer avant de publier.\n' + erreurs.map((e) => `  - ${e}`).join('\n'));
		process.exit(1);
	}
	console.log('Dépôt public : rien de privé dans les fichiers versionnés.');
}
