import { and, desc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/client';
import { changeLog, persons, places, recits, sources } from '../db/schema';
import { derive, syncRows, type CanonData, type Planned } from './demo';

/** Auteur au journal de tout ce que pose l'import privé. */
export const FAMILLE_AUTHOR = 'famille.json';
/** Dernières écritures qu'il a le droit de reprendre : les siennes et celles de la démo (ex. le placeholder `pere`). */
const TOUCHABLES = [FAMILLE_AUTHOR, 'démo', 'import-demo'];

const ID = /^[a-z0-9_-]{1,64}$/;
const MAX_LIGNES = 5000;
const MAX_RECITS = 200;
const MAX_LABEL = 300;
const MAX_SECTIONS = 100;
/** Longueurs bornées d'un récit (en caractères). */
const LONG = { titre: 200, periode: 100, accroche: 2000, pourquoi: 4000, texte: 20000, contexte: 2000, url: 2000 };

type Moment = { annee?: number; date?: string; lieu?: string; statut?: string } | null;

export type FamillePerson = {
	id: string;
	prenom: string;
	nom: string;
	sexe?: string;
	vivant?: boolean;
	fonction?: string;
	note?: string;
	parents?: string[];
	conjoints?: string[];
	sources?: string[];
	/** Identifiant d'une personne déjà en base dont cette personne prend la place (ex. `pere`, `oscar`). */
	remplace?: string;
	naissance?: Moment;
	deces?: Moment;
};

/** Un récit privé : même forme qu'un élément de `CANON_RECITS.recits` (maquette/recits.js). */
export type FamilleRecit = {
	id: string;
	numero?: number;
	titre: string;
	periode?: string;
	accroche: string;
	pourquoi?: string;
	sections: {
		texte: string;
		annee: number;
		camera: { lat: number; lng: number; zoom: number };
		personnes?: string[];
		lieux?: string[];
		source?: string;
		contexte?: { texte: string; url?: string };
	}[];
};

export type FamilleInput = {
	persons: FamillePerson[];
	residences?: CanonData['residences'];
	events?: CanonData['events'];
	recits?: FamilleRecit[];
	/** Sources privées (qui nomment des vivants), `{ id: { label, url } }` ; `lireFamille` accepte aussi une liste `[{ id, label, url }]`. */
	sources?: Record<string, { label: string; url: string | null }>;
};

export type FamilleReport = { ajoutes: number; misAJour: number; ignores: number };

/** Forme canonique (clés triées) pour comparer deux récits : jsonb ne garde pas l'ordre des clés. */
const cle = (v: unknown): string =>
	JSON.stringify(v, (_k, x) =>
		x && typeof x === 'object' && !Array.isArray(x) ? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b))) : x
	);

/** Entrée invalide : le message dit quoi corriger dans famille.json. */
export class FamilleError extends Error {}

const refuse = (msg: string): never => {
	throw new FamilleError(msg);
};
const estObjet = (v: unknown): v is Record<string, unknown> => !!v && typeof v === 'object' && !Array.isArray(v);
const texte = (v: unknown) => typeof v === 'string';
const listeId = (v: unknown, nom: string): string[] => {
	if (v === undefined) return [];
	if (!Array.isArray(v) || v.some((x) => !texte(x) || !ID.test(x as string))) refuse(`${nom} : liste d'identifiants attendue`);
	return v as string[];
};

/** Vérifie la forme du corps (rien n'est supposé : il vient du réseau). */
export function lireFamille(corps: unknown): FamilleInput {
	if (!estObjet(corps) || !Array.isArray(corps.persons)) return refuse('corps : { persons: [...] } attendu');
	for (const k of ['persons', 'residences', 'events'] as const) {
		const v = corps[k];
		if (v !== undefined && (!Array.isArray(v) || v.length > MAX_LIGNES)) refuse(`${k} : liste de ${MAX_LIGNES} lignes au plus`);
	}
	if (corps.recits !== undefined && (!Array.isArray(corps.recits) || corps.recits.length > MAX_RECITS))
		refuse(`recits : liste de ${MAX_RECITS} récits au plus`);
	const ids = new Set<string>();
	for (const p of corps.persons as unknown[]) {
		if (!estObjet(p) || !texte(p.id) || !ID.test(p.id)) return refuse('persons : chaque personne a un id [a-z0-9_-]');
		if (ids.has(p.id)) refuse(`persons : id en double ${p.id}`);
		ids.add(p.id);
		if (!texte(p.prenom) || !texte(p.nom)) refuse(`${p.id} : prenom et nom (texte, nom peut être vide) attendus`);
		for (const k of ['sexe', 'fonction', 'note'] as const)
			if (p[k] !== undefined && !texte(p[k])) refuse(`${p.id}.${k} : texte attendu`);
		if (p.vivant !== undefined && typeof p.vivant !== 'boolean') refuse(`${p.id}.vivant : booléen attendu`);
		if (p.remplace !== undefined && (!texte(p.remplace) || !ID.test(p.remplace))) refuse(`${p.id}.remplace : identifiant attendu`);
		for (const k of ['parents', 'conjoints', 'sources'] as const) listeId(p[k], `${p.id}.${k}`);
		for (const k of ['naissance', 'deces'] as const) {
			const m = p[k];
			if (m == null) continue;
			if (!estObjet(m) || (m.annee !== undefined && !Number.isInteger(m.annee)) || (m.date !== undefined && !texte(m.date)) || (m.lieu !== undefined && !texte(m.lieu)))
				refuse(`${p.id}.${k} : { annee, date?, lieu?, statut? } attendu`);
		}
	}
	for (const r of (corps.residences ?? []) as unknown[])
		if (!estObjet(r) || !texte(r.personne) || !texte(r.lieu) || !Number.isInteger(r.de) || !Number.isInteger(r.a))
			refuse('residences : { personne, lieu, de, a } attendu');
	for (const e of (corps.events ?? []) as unknown[]) {
		if (!estObjet(e) || !texte(e.id) || !ID.test(e.id) || !texte(e.titre) || !Number.isInteger(e.annee))
			return refuse('events : { id, annee, titre, personnes } attendu');
		listeId(e.personnes, `${e.id}.personnes`);
	}
	lireRecits((corps.recits ?? []) as unknown[]);
	if (corps.sources !== undefined) corps.sources = lireSources(corps.sources);
	return corps as unknown as FamilleInput;
}

const nombre = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** Texte non vide d'au plus `max` caractères (ou, si `facultatif`, absent). */
const bornee = (v: unknown, nom: string, max: number, facultatif = false): void => {
	if (v === undefined && facultatif) return;
	if (!texte(v) || (!facultatif && !(v as string).trim()) || (v as string).length > max) refuse(`${nom} : texte${facultatif ? '' : ' non vide'} de ${max} caractères au plus attendu`);
};

/** Sources privées : objet `{ id: { label, url } }` ou liste `[{ id, label, url }]`, rendues en objet. */
function lireSources(v: unknown): Record<string, { label: string; url: string | null }> {
	const entrees: [unknown, unknown][] = Array.isArray(v)
		? v.map((x) => [estObjet(x) ? x.id : undefined, x])
		: estObjet(v)
			? Object.entries(v)
			: refuse('sources : objet { id: { label, url } } ou liste [{ id, label, url }] attendu');
	if (entrees.length > MAX_LIGNES) refuse(`sources : ${MAX_LIGNES} sources au plus`);
	const out: Record<string, { label: string; url: string | null }> = {};
	for (const [id, x] of entrees) {
		if (!texte(id) || !ID.test(id)) return refuse('sources : chaque source a un id [a-z0-9_-]');
		if (id in out) refuse(`sources : id en double ${id}`);
		if (!estObjet(x)) return refuse(`sources.${id} : { label, url } attendu`);
		bornee(x.label, `sources.${id}.label`, MAX_LABEL);
		const url = x.url ?? null;
		if (url !== null && (!texte(url) || url.length > LONG.url || !/^https?:\/\//i.test(url))) refuse(`sources.${id}.url : adresse http(s) ou null attendu`);
		out[id] = { label: x.label as string, url: url as string | null };
	}
	return out;
}

function lireRecits(liste: unknown[]): void {
	const vus = new Set<string>();
	for (const r of liste) {
		if (!estObjet(r) || !texte(r.id) || !ID.test(r.id)) return refuse('recits : chaque récit a un id [a-z0-9_-]');
		if (vus.has(r.id)) refuse(`recits : id en double ${r.id}`);
		vus.add(r.id);
		bornee(r.titre, `${r.id}.titre`, LONG.titre);
		bornee(r.accroche, `${r.id}.accroche`, LONG.accroche);
		bornee(r.periode, `${r.id}.periode`, LONG.periode, true);
		bornee(r.pourquoi, `${r.id}.pourquoi`, LONG.pourquoi, true);
		if (r.numero !== undefined && !Number.isInteger(r.numero)) refuse(`${r.id}.numero : entier attendu`);
		if (!Array.isArray(r.sections) || !r.sections.length || r.sections.length > MAX_SECTIONS)
			refuse(`${r.id}.sections : liste de 1 à ${MAX_SECTIONS} sections attendue`);
		(r.sections as unknown[]).forEach((s, i) => {
			const ou = `${r.id}.sections[${i}]`;
			if (!estObjet(s)) return refuse(`${ou} : objet attendu`);
			bornee(s.texte, `${ou}.texte`, LONG.texte);
			if (!nombre(s.annee)) refuse(`${ou}.annee : nombre attendu`);
			const c = s.camera;
			if (!estObjet(c) || !nombre(c.lat) || !nombre(c.lng) || !nombre(c.zoom)) refuse(`${ou}.camera : { lat, lng, zoom } numériques attendus`);
			listeId(s.personnes, `${ou}.personnes`);
			listeId(s.lieux, `${ou}.lieux`);
			if (s.source !== undefined && (!texte(s.source) || !ID.test(s.source))) refuse(`${ou}.source : identifiant de source attendu`);
			if (s.contexte !== undefined) {
				const k = s.contexte;
				if (!estObjet(k)) return refuse(`${ou}.contexte : { texte, url? } attendu`);
				bornee(k.texte, `${ou}.contexte.texte`, LONG.contexte);
				bornee(k.url, `${ou}.contexte.url`, LONG.url, true);
				if (k.url !== undefined && !/^https?:\/\//i.test(k.url as string)) refuse(`${ou}.contexte.url : adresse http(s) attendue`);
			}
		});
	}
}

/**
 * Pose les personnes (vivants compris), filiations, unions, résidences et événements de `famille.json` en base,
 * par applyChange, origine `import`, auteur `famille.json`. Idempotent ; ne supprime jamais ; une ligne
 * dont la dernière écriture est humaine (chat, formulaire, annulation) est ignorée. Une personne avec `remplace`
 * met à jour la ligne existante (ex. `pere`) au lieu d'en créer une.
 */
export async function importFamille(db: Db, input: FamilleInput): Promise<FamilleReport> {
	return db.transaction(async (tx) => {
		const t = tx as unknown as Db;
		const enBase = new Set((await t.select({ id: persons.id }).from(persons)).map((p) => p.id));

		const alias = new Map<string, string>();
		const cibles = new Set<string>();
		for (const p of input.persons) {
			if (!p.remplace) continue;
			if (!enBase.has(p.remplace)) refuse(`${p.id}.remplace : « ${p.remplace} » n'existe pas en base`);
			if (cibles.has(p.remplace)) refuse(`remplace : « ${p.remplace} » visé deux fois`);
			cibles.add(p.remplace);
			alias.set(p.id, p.remplace);
		}
		const id = (x: string) => alias.get(x) ?? x;

		const connus = new Set([...enBase, ...input.persons.map((p) => id(p.id))]);
		const exigerPersonne = (x: string, ou: string) => {
			if (!connus.has(x)) refuse(`${ou} : personne inconnue « ${x} »`);
		};
		// Une source privée ne reprend jamais la place d'une source publique : si l'id existe déjà, il doit venir de cet import.
		const privees = input.sources ?? {};
		const idsPrivees = Object.keys(privees);
		if (idsPrivees.length) {
			const deja = await t.select({ id: sources.id }).from(sources).where(inArray(sources.id, idsPrivees));
			for (const { id: sid } of deja) {
				const [dernier] = await t
					.select({ author: changeLog.author })
					.from(changeLog)
					.where(and(eq(changeLog.tableName, 'sources'), eq(changeLog.rowId, sid)))
					.orderBy(desc(changeLog.id))
					.limit(1);
				if (dernier?.author !== FAMILLE_AUTHOR) refuse(`sources.${sid} : cet identifiant existe déjà (source publique ou modifiée à la main)`);
			}
		}
		const data: CanonData = { sources: { ...privees }, places: [], residences: [], events: [], persons: [] };
		for (const p of input.persons) {
			const pid = id(p.id);
			const parents = (p.parents ?? []).map(id);
			const conjoints = (p.conjoints ?? []).map(id);
			for (const x of parents) {
				exigerPersonne(x, `${p.id}.parents`);
				if (x === pid) refuse(`${p.id} : parent de lui-même`);
			}
			for (const x of conjoints) exigerPersonne(x, `${p.id}.conjoints`);
			data.persons.push({
				id: pid,
				prenom: p.prenom,
				nom: p.nom,
				sexe: p.sexe,
				vivant: p.vivant,
				fonction: p.fonction,
				note: p.note,
				parents,
				conjoints,
				sources: p.sources,
				naissance: (p.naissance ?? null) as never,
				deces: (p.deces ?? null) as never
			});
		}
		data.events = (input.events ?? []).map((e) => ({ ...e, personnes: e.personnes.map(id) }));
		for (const e of data.events) for (const x of e.personnes) exigerPersonne(x, `${e.id}.personnes`);
		const residences = (input.residences ?? []).map((r) => ({ ...r, personne: id(r.personne) }));
		for (const r of residences) exigerPersonne(r.personne, 'residences');

		// Les lieux et sources visés doivent déjà exister (publics) : l'import n'en crée pas.
		const lieux = new Set<string>();
		const srcs = new Set<string>();
		for (const p of data.persons) {
			for (const m of [p.naissance, p.deces]) if (m?.lieu) lieux.add(m.lieu);
			for (const s of p.sources ?? []) srcs.add(s);
		}
		for (const e of data.events) {
			if (e.lieu) lieux.add(e.lieu);
			if (e.source) srcs.add(e.source);
		}
		for (const r of residences) lieux.add(r.lieu);
		const trouves = async (table: typeof places | typeof sources, ids: Set<string>) =>
			ids.size ? new Set((await t.select({ id: table.id }).from(table).where(inArray(table.id, [...ids]))).map((x) => x.id)) : new Set<string>();
		const lieuxBase = await trouves(places, lieux);
		for (const l of lieux) if (!lieuxBase.has(l)) refuse(`lieu inconnu « ${l} » (les lieux sont publics, dans data.js)`);
		const srcBase = new Set([...(await trouves(sources, srcs)), ...idsPrivees]);
		for (const s of srcs) if (!srcBase.has(s)) refuse(`source inconnue « ${s} »`);

		// Récits privés : personnes, lieux et sources visés doivent exister ; les ids de personnes suivent les `remplace`.
		const lesRecits = (input.recits ?? []).map((r) => ({
			...r,
			sections: r.sections.map((sec) => ({ ...sec, personnes: (sec.personnes ?? []).map(id) }))
		}));
		const lieuxR = new Set<string>();
		const srcR = new Set<string>();
		for (const r of lesRecits)
			for (const sec of r.sections) {
				for (const x of sec.personnes) exigerPersonne(x, `${r.id}.personnes`);
				for (const l of sec.lieux ?? []) lieuxR.add(l);
				if (sec.source) srcR.add(sec.source);
			}
		const lieuxRBase = await trouves(places, lieuxR);
		for (const l of lieuxR) if (!lieuxRBase.has(l)) refuse(`recits : lieu inconnu « ${l} »`);
		const srcRBase = new Set([...(await trouves(sources, srcR)), ...idsPrivees]);
		for (const x of srcR) if (!srcRBase.has(x)) refuse(`recits : source inconnue « ${x} »`);

		const { rows } = derive(data);
		// Un champ absent du fichier ne vide pas une ligne existante (ex. `oscar` complété sans sexe).
		const sansDefaut = new Map(data.persons.map((p) => [p.id, p]));
		for (const r of rows) {
			if (r.table !== 'persons') continue;
			const p = sansDefaut.get(r.rowId)!;
			if (p.sexe === undefined) delete r.values.sex;
			if (p.fonction === undefined && p.note === undefined) delete r.values.notes;
			if (p.vivant === undefined) delete r.values.living;
		}
		const planned: Planned[] = [
			...rows,
			...residences.map((r) => ({
				table: 'residences' as const,
				rowId: `famille-res-${r.personne}-${r.lieu}-${r.de}`,
				values: {
					personId: r.personne,
					placeId: r.lieu,
					from: { kind: 'exact', from: String(r.de) },
					to: { kind: 'exact', from: String(r.a) },
					status: r.statut ?? 'fait'
				}
			}))
		];
		const { ajoutes, misAJour, ignores } = await syncRows(t, planned, {
			author: FAMILLE_AUTHOR,
			touchables: TOUCHABLES,
			supprimer: false
		});

		// Récits : upsert par id ; une ligne identique n'est pas comptée, rien n'est supprimé.
		let rAjoutes = 0;
		let rMisAJour = 0;
		if (lesRecits.length) {
			const existants = new Map(
				(await t.select().from(recits).where(inArray(recits.id, lesRecits.map((r) => r.id)))).map((r) => [r.id, r.data])
			);
			for (const r of lesRecits) {
				const avant = existants.get(r.id);
				if (avant !== undefined && cle(avant) === cle(r)) continue;
				await t
					.insert(recits)
					.values({ id: r.id, data: r, auteur: FAMILLE_AUTHOR })
					.onConflictDoUpdate({ target: recits.id, set: { data: r, auteur: FAMILLE_AUTHOR, maj: new Date() } });
				if (avant === undefined) rAjoutes++;
				else rMisAJour++;
			}
		}
		return { ajoutes: ajoutes + rAjoutes, misAJour: misAJour + rMisAJour, ignores };
	});
}
