import { desc, inArray } from 'drizzle-orm';
import type { Db } from '../db/client';
import { applyChange, TABLES, type Change } from '../archive/changes';
import { changeLog } from '../db/schema';
import type { FactStatus } from '../db/schema';
import type { FuzzyDate } from '../../domain/fuzzy-date';
import type { ImportReport } from './report';

export type { ImportReport };

type Birth = { annee?: number; date?: string; lieu?: string; statut?: FactStatus } | null;

/** Forme de `window.CANON_DATA` (maquette/data.js). */
export type CanonData = {
	sources: Record<string, { label: string; url: string | null }>;
	persons: {
		id: string;
		prenom: string;
		nom: string;
		sexe?: string;
		vivant?: boolean;
		fonction?: string;
		note?: string;
		parents: string[];
		parentStatut?: FactStatus;
		conjoints: string[];
		sources?: string[];
		naissance?: Birth;
		deces?: Birth;
	}[];
	places: {
		id: string;
		nom: string;
		nomsHistoriques?: string[];
		lat?: number;
		lng?: number;
		type?: string;
		statut?: FactStatus;
		role?: string;
		sources?: string[];
	}[];
	residences: { personne: string; lieu: string; de: number; a: number; statut?: FactStatus }[];
	events: {
		id: string;
		annee: number;
		titre: string;
		lieu?: string;
		personnes: string[];
		statut?: FactStatus;
		source?: string;
	}[];
};

const AUTHOR = 'import-demo';
const year = (n: number): FuzzyDate => ({ kind: 'exact', from: String(n) });

export type Planned = { table: Change['table']; rowId: string; values: Record<string, unknown> };

/** Lignes de faits dérivées de data.js, dans l'ordre d'écriture (les clés étrangères d'abord). */
export function derive(data: CanonData): { rows: Planned[]; report: ImportReport } {
	const report: ImportReport = { persons: 0, places: 0, events: 0, warnings: [] };
	const rows: Planned[] = [];
	const add = (table: Change['table'], rowId: string, values: Record<string, unknown>) =>
		void rows.push({ table, rowId, values });
	const factSources: [string, string, string[] | undefined][] = [];

	for (const [id, s] of Object.entries(data.sources))
		add('sources', id, { label: s.label, url: s.url, kind: s.url ? 'web' : 'reference' });

	for (const p of data.persons) {
		const notes = [p.fonction, p.note].filter(Boolean).join('\n');
		add('persons', p.id, {
			given: p.prenom,
			surname: p.nom,
			sex: p.sexe === 'M' || p.sexe === 'F' ? p.sexe : '',
			living: !!p.vivant,
			notes
		});
		report.persons++;
		factSources.push(['persons', p.id, p.sources]);
	}

	for (const p of data.places) {
		add('places', p.id, {
			name: p.nom,
			historicNames: p.nomsHistoriques ?? [],
			lat: p.lat ?? null,
			lng: p.lng ?? null,
			kind: p.type ?? ''
		});
		report.places++;
		factSources.push(['places', p.id, p.sources]);
	}

	const pairs = new Set<string>();
	for (const p of data.persons) {
		for (const parent of p.parents)
			add('filiations', `${parent}|${p.id}`, {
				parentId: parent,
				childId: p.id,
				kind: 'naturelle',
				status: p.parentStatut ?? 'fait'
			});
		for (const other of p.conjoints) {
			const [a, b] = [p.id, other].sort();
			if (pairs.has(`${a}|${b}`)) continue;
			pairs.add(`${a}|${b}`);
			add('unions', `union-${a}-${b}`, { aId: a, bId: b, kind: 'mariage', date: null });
		}
	}

	for (const e of data.events) {
		add('events', e.id, {
			kind: 'evenement',
			date: year(e.annee),
			placeId: e.lieu ?? null,
			title: e.titre,
			status: e.statut ?? 'fait'
		});
		report.events++;
		for (const personId of e.personnes)
			add('event_persons', `${e.id}|${personId}|participant`, {
				eventId: e.id,
				personId,
				role: 'participant'
			});
		factSources.push(['events', e.id, e.source ? [e.source] : []]);
	}

	for (const p of data.persons)
		for (const [kind, b, label] of [
			['naissance', p.naissance, 'Naissance'],
			['deces', p.deces, 'Décès']
		] as const) {
			const when = b?.date ?? (b?.annee !== undefined ? String(b.annee) : undefined);
			if (!b || !when) continue;
			const id = `${kind}-${p.id}`;
			add('events', id, {
				kind,
				date: { kind: 'exact', from: when } satisfies FuzzyDate,
				placeId: b.lieu ?? null,
				title: `${label} de ${p.prenom}`,
				status: b.statut ?? 'fait'
			});
			report.events++;
			add('event_persons', `${id}|${p.id}|sujet`, { eventId: id, personId: p.id, role: 'sujet' });
		}

	let n = 0;
	for (const r of data.residences)
		add('residences', `res-${++n}`, {
			personId: r.personne,
			placeId: r.lieu,
			from: year(r.de),
			to: year(r.a),
			status: r.statut ?? 'fait'
		});

	for (const [table, id, ids] of factSources)
		for (const sourceId of new Set(ids ?? []))
			add('fact_sources', `${table}|${id}|${sourceId}`, { factTable: table, factId: id, sourceId });

	return { rows, report };
}

/** Remplit la base avec le jeu de démo historique sourcé. Tout passe par applyChange. */
export async function importDemo(db: Db, data: CanonData): Promise<ImportReport> {
	const { rows, report } = derive(data);
	for (const r of rows)
		await applyChange(db, { table: r.table, rowId: r.rowId, op: 'insert', values: r.values }, AUTHOR, 'import');
	return report;
}

const SYNC_AUTHOR = 'démo';
const DEMO_AUTHORS = [AUTHOR, SYNC_AUTHOR];
const LINK_TABLES = ['filiations', 'unions', 'event_persons', 'residences', 'fact_sources'] as const;

/** Valeur comparable : undefined = null, réels au pas du `real`, clés d'objet triées (jsonb les réordonne). */
const norm = (v: unknown): string =>
	JSON.stringify(v ?? null, (_, x) =>
		typeof x === 'number'
			? Math.fround(x)
			: x && typeof x === 'object' && !Array.isArray(x)
				? Object.fromEntries(Object.entries(x).sort(([a], [b]) => a.localeCompare(b)))
				: x
	);

/**
 * Aligne la base sur data.js à chaque démarrage, sans rien écraser de ce que des humains ont écrit.
 * Ligne absente : insérée (sauf si un humain l'a supprimée). Ligne présente et différente : mise à jour
 * seulement si sa dernière écriture au journal est un import de la démo ; sinon ignorée. Ne supprime que les lignes de liens
 * (filiations, unions, event_persons, residences, fact_sources) devenues absentes de data.js et jamais touchées par un humain.
 * Une seule transaction ; idempotent.
 */
export async function syncDemo(
	db: Db,
	data: CanonData
): Promise<{ ajoutes: number; misAJour: number; ignores: number; supprimes: number }> {
	const { rows } = derive(data);
	return db.transaction((tx) =>
		syncRows(tx as unknown as Db, rows, { author: SYNC_AUTHOR, touchables: DEMO_AUTHORS, supprimer: true })
	);
}

/**
 * Cœur commun de syncDemo et de l'import privé : applique des lignes prévues par applyChange (origine `import`),
 * dans la transaction `t`. Une ligne dont la dernière écriture n'est pas un import d'un des auteurs `touchables`
 * (chat, formulaire, annulation, autre import) est ignorée. `supprimer` : retire les lignes de liens devenues absentes.
 */
export async function syncRows(
	t: Db,
	rows: Planned[],
	opts: { author: string; touchables: string[]; supprimer: boolean }
): Promise<{ ajoutes: number; misAJour: number; ignores: number; supprimes: number }> {
	const { author: SYNC, touchables } = { author: opts.author, touchables: opts.touchables };
	{
		const out = { ajoutes: 0, misAJour: 0, ignores: 0, supprimes: 0 };

		const lastLog = new Map<string, { origin: string; author: string; undoOf: number | null }>();
		for (const l of await t
			.selectDistinctOn([changeLog.tableName, changeLog.rowId], {
				table: changeLog.tableName,
				rowId: changeLog.rowId,
				origin: changeLog.origin,
				author: changeLog.author,
				undoOf: changeLog.undoOf
			})
			.from(changeLog)
			.orderBy(changeLog.tableName, changeLog.rowId, desc(changeLog.id)))
			lastLog.set(`${l.table}|${l.rowId}`, l);
		/** Dernière écriture faite par un import autorisé (pas une annulation). */
		const byImport = (table: string, rowId: string) => {
			const l = lastLog.get(`${table}|${rowId}`);
			return !l || (l.origin === 'import' && l.undoOf === null && touchables.includes(l.author));
		};

		const existing = new Map<string, Record<string, unknown>>();
		for (const name of new Set(rows.map((r) => r.table))) {
			const { table, pk } = TABLES[name];
			for (const row of (await t.select().from(table as never)) as Record<string, unknown>[])
				existing.set(`${name}|${pk.map((k) => String(row[k])).join('|')}`, row);
		}

		for (const r of rows) {
			const current = existing.get(`${r.table}|${r.rowId}`);
			if (!current) {
				if (!byImport(r.table, r.rowId)) {
					out.ignores++;
					continue;
				}
				await applyChange(t, { table: r.table, rowId: r.rowId, op: 'insert', values: r.values }, SYNC, 'import');
				out.ajoutes++;
				continue;
			}
			const diff = Object.fromEntries(
				Object.entries(r.values).filter(([k, v]) => norm(v) !== norm(current[k]))
			);
			if (Object.keys(diff).length === 0) continue;
			if (!byImport(r.table, r.rowId)) {
				out.ignores++;
				continue;
			}
			await applyChange(t, { table: r.table, rowId: r.rowId, op: 'update', values: diff }, SYNC, 'import');
			out.misAJour++;
		}

		if (!opts.supprimer) return out;
		// Suppression, tables de liens seulement : ligne absente de data.js dont tout le journal est de la démo
		// (import par `import-demo` ou `démo`, jamais le chat, un formulaire, une annulation ni un autre import comme GEDCOM).
		const wanted = new Set(rows.map((r) => `${r.table}|${r.rowId}`));
		const history = await t
			.select({
				table: changeLog.tableName,
				rowId: changeLog.rowId,
				origin: changeLog.origin,
				author: changeLog.author,
				undoOf: changeLog.undoOf
			})
			.from(changeLog)
			.where(inArray(changeLog.tableName, [...LINK_TABLES]));
		const pure = new Map<string, boolean>();
		for (const h of history) {
			const k = `${h.table}|${h.rowId}`;
			const demo = h.origin === 'import' && h.undoOf === null && DEMO_AUTHORS.includes(h.author);
			pure.set(k, (pure.get(k) ?? true) && demo);
		}
		for (const name of LINK_TABLES) {
			const { table, pk } = TABLES[name];
			for (const row of (await t.select().from(table as never)) as Record<string, unknown>[]) {
				const rowId = pk.map((k) => String(row[k])).join('|');
				const k = `${name}|${rowId}`;
				if (wanted.has(k) || pure.get(k) !== true) continue;
				await applyChange(t, { table: name, rowId, op: 'delete' }, SYNC, 'import');
				out.supprimes++;
			}
		}
		return out;
	}
}
