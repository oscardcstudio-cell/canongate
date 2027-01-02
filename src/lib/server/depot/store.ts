import { randomBytes } from 'node:crypto';
import { copyFile, mkdir, readdir, readFile, rename, rm, stat, unlink, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

export type DepotFichier = { uploadId: string; nomFichier: string; taille: number; type: string };
export type DepotLien = { table: 'persons' | 'places' | 'events' | 'objets' | 'documents'; id: string };
export type Depot = {
	id: string;
	nom: string;
	note: string;
	fichiers: DepotFichier[];
	lien?: DepotLien;
	/** Clé aléatoire choisie par le navigateur : renvoyer le même dépôt ne le crée qu'une fois. */
	cle?: string;
	recuLe: string;
	statut: 'nouveau' | 'telecharge' | 'traite';
};

export class DepotError extends Error {
	constructor(public code: string) {
		super(code);
		this.name = 'DepotError';
	}
}

const ID_DEPOT = /^\d{8}-\d{6}-[0-9a-f]{6}$/;
const ID_UPLOAD = /^[A-Za-z0-9_-]{8,64}$/;
const CLE_DEPOT = /^[A-Za-z0-9-]{8,64}$/;
const ID_LIEN = /^[\p{L}\p{N}_-]{1,100}$/u;
const TABLES = ['persons', 'places', 'events', 'objets', 'documents'] as const;
const STATUTS = ['nouveau', 'telecharge', 'traite'] as const;

/** Dossier de la boîte de réception : `CANON_INBOX_DIR`, sinon `data/private/inbox`. */
export const inboxDir = () => process.env.CANON_INBOX_DIR ?? join(process.cwd(), 'data', 'private', 'inbox');
/** Fichiers en cours d'envoi par tus. */
export const tusDir = () => join(inboxDir(), '.tus');

export const idDepotValide = (id: string) => ID_DEPOT.test(id);

function nouvelId(): string {
	const d = new Date();
	const p = (n: number, l = 2) => String(n).padStart(l, '0');
	const date = `${d.getUTCFullYear()}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}`;
	const heure = `${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}`;
	return `${date}-${heure}-${randomBytes(3).toString('hex')}`;
}

const RESERVES = /^(con|prn|aux|nul|com[1-9]|lpt[1-9])$/i;

/** Nom de fichier sûr : ni séparateur, ni `..`, ni caractère interdit sous Windows. */
export function nomSur(brut: string): string {
	let n = basename(brut.replace(/\\/g, '/'));
	n = n.replace(/[\u0000-\u001f<>:"|?*]/g, '_').replace(/\.{2,}/g, '.').replace(/^\.+/, '').trim();
	if (n.length > 150) {
		const dot = n.lastIndexOf('.');
		const ext = dot > 0 && n.length - dot <= 12 ? n.slice(dot) : '';
		n = n.slice(0, 150 - ext.length) + ext;
	}
	n = n || 'fichier';
	// Noms réservés de Windows (CON, NUL, COM1…), avec ou sans extension : on préfixe.
	if (RESERVES.test(n.split('.')[0].trim())) n = `_${n}`;
	return n;
}

function nomLibre(nom: string, pris: Set<string>): string {
	if (!pris.has(nom.toLowerCase())) return nom;
	const dot = nom.lastIndexOf('.');
	const [base, ext] = dot > 0 ? [nom.slice(0, dot), nom.slice(dot)] : [nom, ''];
	for (let i = 2; ; i++) {
		const essai = `${base} (${i})${ext}`;
		if (!pris.has(essai.toLowerCase())) return essai;
	}
}

async function deplacer(de: string, vers: string) {
	try {
		await rename(de, vers);
	} catch (e) {
		if ((e as NodeJS.ErrnoException).code !== 'EXDEV') throw e;
		await copyFile(de, vers);
		await unlink(de);
	}
}

async function ecrireDepot(d: Depot) {
	const dossier = join(inboxDir(), d.id);
	await mkdir(dossier, { recursive: true });
	const tmp = join(dossier, `.depot.${randomBytes(4).toString('hex')}.tmp`);
	await writeFile(tmp, JSON.stringify(d, null, 2));
	await rename(tmp, join(dossier, 'depot.json'));
}

/** Un envoi tus est fini quand le fichier a la taille annoncée ; sans taille annoncée, il ne l'est jamais. */
async function tailleFinie(uploadId: string): Promise<number> {
	if (!ID_UPLOAD.test(uploadId)) throw new DepotError('fichier_invalide');
	const chemin = join(tusDir(), uploadId);
	let taille: number;
	try {
		taille = (await stat(chemin)).size;
	} catch {
		throw new DepotError('fichier_introuvable');
	}
	try {
		const info = JSON.parse(await readFile(`${chemin}.json`, 'utf8')) as { size?: number };
		if (typeof info.size !== 'number' || info.size !== taille) throw new DepotError('fichier_incomplet');
	} catch (e) {
		if (e instanceof DepotError) throw e;
	}
	return taille;
}

const enCours = new Map<string, Promise<Depot>>();

/**
 * Crée un dépôt. Avec une `cle`, l'appel est idempotent : la même clé renvoie le dépôt déjà créé
 * (même si ses fichiers ont déjà quitté `.tus/`), y compris deux appels simultanés.
 */
export async function creerDepot(input: Omit<Depot, 'id' | 'recuLe' | 'statut'>): Promise<Depot> {
	const cle = input.cle;
	if (cle === undefined || cle === '') return creerDepotUneFois(input);
	if (!CLE_DEPOT.test(cle)) throw new DepotError('cle_invalide');
	const deja = enCours.get(cle);
	if (deja) return deja;
	const p = (async () => (await listerDepots()).find((d) => d.cle === cle) ?? creerDepotUneFois(input))().finally(() => enCours.delete(cle));
	enCours.set(cle, p);
	return p;
}

async function creerDepotUneFois(input: Omit<Depot, 'id' | 'recuLe' | 'statut'>): Promise<Depot> {
	const nom = (input.nom ?? '').trim().slice(0, 200);
	if (!nom) throw new DepotError('nom_requis');
	const note = (input.note ?? '').trim();
	const fichiers = input.fichiers ?? [];
	if (!note && fichiers.length === 0) throw new DepotError('depot_vide');
	let lien: DepotLien | undefined;
	if (input.lien) {
		if (!TABLES.includes(input.lien.table) || !ID_LIEN.test(input.lien.id)) throw new DepotError('lien_invalide');
		lien = { table: input.lien.table, id: input.lien.id };
	}
	if (new Set(fichiers.map((f) => f.uploadId)).size !== fichiers.length) throw new DepotError('fichier_double');
	// Tout est vérifié avant de déplacer le moindre fichier.
	const tailles = await Promise.all(fichiers.map((f) => tailleFinie(f.uploadId)));

	const id = nouvelId();
	const dossier = join(inboxDir(), id);
	await mkdir(dossier, { recursive: true });
	const pris = new Set(['depot.json']);
	const final: DepotFichier[] = [];
	for (const [i, f] of fichiers.entries()) {
		const nomFichier = nomLibre(nomSur(f.nomFichier ?? ''), pris);
		pris.add(nomFichier.toLowerCase());
		await deplacer(join(tusDir(), f.uploadId), join(dossier, nomFichier));
		await rm(join(tusDir(), `${f.uploadId}.json`), { force: true });
		final.push({ uploadId: f.uploadId, nomFichier, taille: tailles[i], type: String(f.type ?? '') });
	}
	const depot: Depot = { id, nom, note, fichiers: final, ...(lien ? { lien } : {}), ...(input.cle ? { cle: input.cle } : {}), recuLe: new Date().toISOString(), statut: 'nouveau' };
	await ecrireDepot(depot);
	return depot;
}

export async function lireDepot(id: string): Promise<Depot | null> {
	if (!idDepotValide(id)) return null;
	try {
		return JSON.parse(await readFile(join(inboxDir(), id, 'depot.json'), 'utf8')) as Depot;
	} catch {
		return null;
	}
}

export async function listerDepots(statut?: Depot['statut']): Promise<Depot[]> {
	let noms: string[];
	try {
		noms = await readdir(inboxDir());
	} catch {
		return [];
	}
	const out: Depot[] = [];
	for (const n of noms.filter(idDepotValide).sort()) {
		const d = await lireDepot(n);
		if (d && (!statut || d.statut === statut)) out.push(d);
	}
	return out;
}

export async function marquer(id: string, statut: Depot['statut']): Promise<void> {
	if (!STATUTS.includes(statut)) throw new DepotError('statut_invalide');
	const d = await lireDepot(id);
	if (!d) throw new DepotError('depot_introuvable');
	await ecrireDepot({ ...d, statut });
}

/** Chemin d'un fichier d'un dépôt, seulement s'il figure dans `depot.json` ; sinon une erreur. */
export async function cheminFichier(id: string, nom: string): Promise<string> {
	if (!idDepotValide(id) || !nom || nom !== basename(nom.replace(/\\/g, '/')) || nom.includes('..') || nom.includes('/') || nom.includes('\\'))
		throw new DepotError('chemin_invalide');
	const d = await lireDepot(id);
	if (!d || !d.fichiers.some((f) => f.nomFichier === nom)) throw new DepotError('fichier_introuvable');
	return join(inboxDir(), id, nom);
}
