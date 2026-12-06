import { inArray } from 'drizzle-orm';
import type { Db } from '../db/client';
import { persons, places, sources } from '../db/schema';
import { derive, syncRows, type CanonData, type Planned } from './demo';

/** Auteur au journal de tout ce que pose l'import privé. */
export const FAMILLE_AUTHOR = 'famille.json';
/** Dernières écritures qu'il a le droit de reprendre : les siennes et celles de la démo (ex. le placeholder `pere`). */
const TOUCHABLES = [FAMILLE_AUTHOR, 'démo', 'import-demo'];

const ID = /^[a-z0-9_-]{1,64}$/;
const MAX_LIGNES = 5000;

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

export type FamilleInput = {
	persons: FamillePerson[];
	residences?: CanonData['residences'];
	events?: CanonData['events'];
};

export type FamilleReport = { ajoutes: number; misAJour: number; ignores: number };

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
	return corps as unknown as FamilleInput;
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
		const data: CanonData = { sources: {}, places: [], residences: [], events: [], persons: [] };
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
		const srcBase = await trouves(sources, srcs);
		for (const s of srcs) if (!srcBase.has(s)) refuse(`source inconnue « ${s} »`);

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
		return { ajoutes, misAJour, ignores };
	});
}
