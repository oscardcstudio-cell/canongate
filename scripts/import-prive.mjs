#!/usr/bin/env node
// Import privé de la famille vivante : data/private/famille.json (jamais versionné) -> POST /api/import/famille.
// Format (même forme que window.CANON_DATA) ; exemple : data/private/famille.exemple.json
//   { "persons": [ { id, prenom, nom, sexe?, vivant?: true, fonction?, note?, parents?: [ids], conjoints?: [ids],
//                    remplace?: "pere"|"oscar"…, naissance?: {annee, date?, lieu?}, deces?, sources?: [ids] } ],
//     "residences"?: [ { personne, lieu, de, a, statut? } ], "events"?: [ { id, annee, titre, lieu?, personnes: [ids] } ] }
// - parents/conjoints peuvent viser des ids publics (andre2, marieange, jacques, bernard, joseph…) ; lieux et sources : ids publics existants.
// - remplace: la personne prend la place de la ligne existante (« pere », « oscar ») au lieu d'en créer une ; ses références suivent.
// - Idempotent : relancer ne duplique rien ; une ligne modifiée depuis (chat, formulaire) n'est jamais écrasée ; rien n'est supprimé.
// Lancer : node scripts/import-prive.mjs [chemin.json]
// Env : CANON_URL (défaut : le site en ligne), CANON_ADMIN_TOKEN (aussi lu dans .env.local, ignoré par git).
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const racine = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function lireEnvLocal() {
	const f = join(racine, '.env.local');
	if (!existsSync(f)) return {};
	const out = {};
	for (const l of readFileSync(f, 'utf8').split(/\r?\n/)) {
		const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/.exec(l);
		if (m) out[m[1]] = m[2].replace(/^(['"])(.*)\1$/, '$2');
	}
	return out;
}

const fin = (msg) => {
	console.error(msg);
	process.exit(1);
};
const local = lireEnvLocal();
const URL_BASE = (process.env.CANON_URL ?? local.CANON_URL ?? 'https://canongate-production.up.railway.app').replace(/\/+$/, '');
const TOKEN = process.env.CANON_ADMIN_TOKEN ?? local.CANON_ADMIN_TOKEN;
if (!TOKEN) fin('CANON_ADMIN_TOKEN manquant : mets-le dans l’environnement ou dans .env.local.');

const fichier = resolve(process.argv[2] ?? join(racine, 'data', 'private', 'famille.json'));
if (!existsSync(fichier)) fin(`Fichier introuvable : ${fichier}`);
let corps;
try {
	corps = JSON.stringify(JSON.parse(readFileSync(fichier, 'utf8')));
} catch (e) {
	fin(`${fichier} : JSON invalide (${e.message})`);
}

const r = await fetch(`${URL_BASE}/api/import/famille`, {
	method: 'POST',
	headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
	body: corps
});
if (r.status === 401) fin('Le serveur refuse le jeton (CANON_ADMIN_TOKEN).');
const rep = await r.json().catch(() => ({}));
if (!r.ok) fin(`Erreur ${r.status} : ${rep.detail ?? rep.erreur ?? 'inconnue'}`);
console.log(`Ajoutés ${rep.ajoutes}, mis à jour ${rep.misAJour}, ignorés ${rep.ignores}.`);
