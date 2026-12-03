#!/usr/bin/env node
// Boîte de réception de Canongate, côté Oscar.
//   node scripts/inbox.mjs pull        télécharge les dépôts « nouveau » vers data/private/inbox/<id>/
//   node scripts/inbox.mjs done <id>   marque un dépôt « traité »
// Env : CANON_URL (défaut : le site en ligne), CANON_ADMIN_TOKEN (aussi lu dans .env.local, ignoré par git).
import { createWriteStream, existsSync, readFileSync } from 'node:fs';
import { mkdir, rename, writeFile } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import { Readable } from 'node:stream';
import { pipeline } from 'node:stream/promises';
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

const local = lireEnvLocal();
const URL_BASE = (process.env.CANON_URL ?? local.CANON_URL ?? 'https://canongate-production.up.railway.app').replace(/\/+$/, '');
const TOKEN = process.env.CANON_ADMIN_TOKEN ?? local.CANON_ADMIN_TOKEN;
const DOSSIER = join(racine, 'data', 'private', 'inbox');

const fin = (msg) => {
	console.error(msg);
	process.exit(1);
};
if (!TOKEN) fin('CANON_ADMIN_TOKEN manquant : mets-le dans l’environnement ou dans .env.local.');

const entetes = { authorization: `Bearer ${TOKEN}` };
async function appel(chemin, init = {}) {
	const r = await fetch(`${URL_BASE}${chemin}`, { ...init, headers: { ...entetes, ...init.headers } });
	if (r.status === 401) fin('Le serveur refuse le jeton (CANON_ADMIN_TOKEN).');
	if (!r.ok) fin(`Erreur ${r.status} sur ${chemin}`);
	return r;
}

const taille = (o) => (o < 1048576 ? `${Math.max(1, Math.round(o / 1024))} Ko` : `${(o / 1048576).toFixed(1)} Mo`);

async function pull() {
	const depots = await (await appel('/api/inbox?statut=nouveau')).json();
	if (!depots.length) return console.log('Rien de nouveau.');
	for (const d of depots) {
		if (!/^\d{8}-\d{6}-[0-9a-f]{6}$/.test(String(d.id))) fin(`Identifiant de dépôt suspect, abandon : ${d.id}`);
		const dir = join(DOSSIER, d.id);
		await mkdir(dir, { recursive: true });
		for (const f of d.fichiers) {
			const nom = basename(String(f.nomFichier).replaceAll('\\', '/'));
			const r = await appel(`/api/inbox/${d.id}/${encodeURIComponent(nom)}`);
			const final = join(dir, nom);
			const part = `${final}.part`;
			await pipeline(Readable.fromWeb(r.body), createWriteStream(part));
			await rename(part, final);
		}
		await writeFile(join(dir, 'depot.json'), JSON.stringify(d, null, 2));
		await appel(`/api/inbox/${d.id}/traite`, {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ statut: 'telecharge' })
		});
		const total = d.fichiers.reduce((s, f) => s + f.taille, 0);
		const lien = d.lien ? ` · à propos de ${d.lien.table}:${d.lien.id}` : '';
		console.log(`${d.id} · ${d.nom} · ${d.fichiers.length} fichier(s)${d.fichiers.length ? ` (${taille(total)})` : ''}${lien}`);
		if (d.note) console.log(`  « ${d.note.length > 120 ? `${d.note.slice(0, 117)}…` : d.note} »`);
	}
	console.log(`${depots.length} dépôt(s) dans ${DOSSIER}`);
}

async function done(id) {
	if (!id) fin('Usage : node scripts/inbox.mjs done <id>');
	await appel(`/api/inbox/${encodeURIComponent(id)}/traite`, {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ statut: 'traite' })
	});
	console.log(`${id} : traité.`);
}

const [cmd, arg] = process.argv.slice(2);
if (cmd === 'pull') await pull();
else if (cmd === 'done') await done(arg);
else fin('Usage : node scripts/inbox.mjs pull | done <id>');
