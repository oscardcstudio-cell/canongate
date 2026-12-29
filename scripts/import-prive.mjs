#!/usr/bin/env node
// Import privé de la famille vivante : data/private/famille.json (jamais versionné) -> POST /api/import/famille.
// Format (même forme que window.CANON_DATA) ; exemple : data/private/famille.exemple.json
//   { "persons": [ { id, prenom, nom, sexe?, vivant?: true, fonction?, note?, parents?: [ids], conjoints?: [ids],
//                    remplace?: "pere"|"oscar"…, naissance?: {annee, date?, lieu?}, deces?, sources?: [ids] } ],
//     "residences"?: [ { personne, lieu, de, a, statut? } ], "events"?: [ { id, annee, titre, lieu?, personnes: [ids] } ],
//     "recits"?: [ { id, numero?, titre, periode?, accroche, pourquoi?,
//                    sections: [ { texte, annee, camera: {lat, lng, zoom}, personnes?: [ids], lieux?: [ids publics], source?: id public,
//                                  contexte?: {texte, url?} } ] } ],
//     "objets"?: [ { id, nom, type, periode?, accroche?, description?, histoire?, matiere?, dimensions?, ouIlEst?, personnes?: [ids], lieux?: [ids],
//                    parcours?: [ {quand?, personne? | nom? | lieu?, texte, statut?, source?} ], suite?, inconnus?: [textes], statut?, sources?: [ids] } ],
//     "photos"?: [ { id, titre, fichier: "photos/x.jpg", ajoutee_par, annee?, legende?, personnes?: [ids], lieux?: [ids], objets?: [ids], retiree?: true } ],
//     "sources"?: { id: { label, url } }  (ou liste [ { id, label, url } ]) ; url = http(s) ou null }
// - sources : sources privées (qui nomment des vivants), importées avant persons et recits, citables par leurs `sources` et par `recits[].sections[].source`.
//   Id libre [a-z0-9_-], label 300 car. au plus ; un id déjà pris par une source publique est refusé. Exportées seulement avec le récit ou la personne qui les cite.
// - recits : récits qui parlent de vivants, même forme qu'un élément de maquette/recits.js ; stockés en base (table recits),
//   jamais dans le repo public ; affichés à côté des récits publics (remplacés par id). Upsert par id ; personnes (ids de ce
//   fichier ou en base), lieux et sources doivent exister. Non envoyés si CANON_MASQUER_VIVANTS=1 et visiteur non éditeur.
// - objets : objets de famille qui touchent des vivants, même forme qu'un élément de `objets` dans maquette/data.js ; upsert par id, comme les récits.
// - photos : JPEG ou PNG, 15 Mo au plus, chemin compté depuis le dossier de famille.json. Le site efface lieu de prise de vue, date et appareil avant de ranger.
//   Une photo sans accord n'entre pas ici ; `retiree: true` l'enlève du site (fiche et fichier).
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
let famille;
try {
	famille = JSON.parse(readFileSync(fichier, 'utf8'));
} catch (e) {
	fin(`${fichier} : JSON invalide (${e.message})`);
}

const photos = Array.isArray(famille.photos) ? famille.photos : [];
for (const p of photos) {
	const chemin = p.retiree ? null : resolve(dirname(fichier), String(p.fichier ?? ''));
	if (chemin && !existsSync(chemin)) fin(`${p.id} : photo introuvable (${chemin})`);
	const r = await fetch(`${URL_BASE}/api/import/photo/${encodeURIComponent(p.id)}`, {
		method: p.retiree ? 'DELETE' : 'PUT',
		headers: { authorization: `Bearer ${TOKEN}`, ...(chemin ? { 'content-type': 'application/octet-stream' } : {}) },
		body: chemin ? readFileSync(chemin) : undefined
	});
	const rep = await r.json().catch(() => ({}));
	if (!r.ok) fin(`${p.id} : photo refusée, erreur ${r.status} (${rep.detail ?? rep.erreur ?? 'inconnue'})`);
	if (chemin) p.fichier = `${p.id}.${rep.ext}`;
}
const corps = JSON.stringify({ ...famille, ...(photos.length ? { photos: photos.filter((p) => !p.retiree) } : {}) });

const r = await fetch(`${URL_BASE}/api/import/famille`, {
	method: 'POST',
	headers: { authorization: `Bearer ${TOKEN}`, 'content-type': 'application/json' },
	body: corps
});
if (r.status === 401) fin('Le serveur refuse le jeton (CANON_ADMIN_TOKEN).');
const rep = await r.json().catch(() => ({}));
if (!r.ok) fin(`Erreur ${r.status} : ${rep.detail ?? rep.erreur ?? 'inconnue'}`);
console.log(`Ajoutés ${rep.ajoutes}, mis à jour ${rep.misAJour}, ignorés ${rep.ignores}.`);
