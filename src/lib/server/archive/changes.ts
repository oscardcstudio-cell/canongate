import { and, eq, gt, isNull } from 'drizzle-orm';
import type { PgColumn, PgTable } from 'drizzle-orm/pg-core';
import type { Db } from '../db/client';
import * as schema from '../db/schema';
import { changeLog } from '../db/schema';
import { personSearchKey } from './search';

type AnyTable = PgTable & Record<string, PgColumn>;

/** Tables de faits, avec les colonnes (clés JS) de leur clé primaire. Ni change_log ni users. */
export const TABLES = {
	persons: { table: schema.persons, pk: ['id'] },
	unions: { table: schema.unions, pk: ['id'] },
	filiations: { table: schema.filiations, pk: ['parentId', 'childId'] },
	places: { table: schema.places, pk: ['id'] },
	events: { table: schema.events, pk: ['id'] },
	event_persons: { table: schema.eventPersons, pk: ['eventId', 'personId', 'role'] },
	sources: { table: schema.sources, pk: ['id'] },
	fact_sources: { table: schema.factSources, pk: ['factTable', 'factId', 'sourceId'] },
	residences: { table: schema.residences, pk: ['id'] },
	documents: { table: schema.documents, pk: ['id'] },
	document_links: { table: schema.documentLinks, pk: ['documentId', 'targetTable', 'targetId'] }
} as const;

export type TableName = keyof typeof TABLES;

export type Change = {
	table: TableName;
	/** Clé primaire ; pour une clé composite, les parties jointes par `|` dans l'ordre du schéma. */
	rowId: string;
	op: 'insert' | 'update' | 'delete';
	values?: Record<string, unknown>;
};

export type Origin = 'form' | 'chat' | 'import';
type Row = Record<string, unknown>;
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const SEP = '|';

function spec(name: string) {
	const s = (TABLES as Record<string, (typeof TABLES)[TableName]>)[name];
	if (!s) throw new Error(`Table inconnue ou non journalisable : ${name}`);
	return { table: s.table as unknown as AnyTable, pk: s.pk as readonly string[] };
}

const rowIdOf = (pk: readonly string[], row: Row) => pk.map((k) => String(row[k])).join(SEP);

function whereRow(table: AnyTable, pk: readonly string[], rowId: string) {
	const parts = rowId.split(SEP);
	if (parts.length !== pk.length) throw new Error(`rowId invalide : ${rowId}`);
	return and(...pk.map((k, i) => eq(table[k], parts[i])))!;
}

/** Colonnes dérivées à recalculer quand la ligne est écrite. */
function withDerived(name: string, row: Row): Row {
	if (name !== 'persons') return row;
	return {
		...row,
		searchKey: personSearchKey({
			given: String(row.given),
			surname: String(row.surname),
			nameVariants: (row.nameVariants as string[] | undefined) ?? []
		})
	};
}

async function getRow(tx: Tx, table: AnyTable, pk: readonly string[], rowId: string) {
	const [row] = await tx.select().from(table).where(whereRow(table, pk, rowId));
	return row as Row | undefined;
}

async function log(
	tx: Tx,
	e: {
		author: string;
		origin: Origin;
		table: string;
		rowId: string;
		before: Row | null;
		after: Row | null;
		undoOf?: number;
	}
) {
	const [r] = await tx
		.insert(changeLog)
		.values({
			author: e.author,
			origin: e.origin,
			tableName: e.table,
			rowId: e.rowId,
			before: e.before,
			after: e.after,
			undoOf: e.undoOf ?? null
		})
		.returning({ id: changeLog.id });
	return r.id;
}

/** Seule porte d'écriture sur les faits : une transaction, une ligne de journal. */
export async function applyChange(
	db: Db,
	change: Change,
	author: string,
	origin: Origin
): Promise<{ logId: number }> {
	const { table, pk } = spec(change.table);
	return db.transaction(async (tx) => {
		const before = await getRow(tx, table, pk, change.rowId);
		let after: Row | null = null;

		if (change.op === 'insert') {
			if (before) throw new Error(`${change.table}/${change.rowId} existe déjà`);
			const values = withDerived(change.table, { ...(change.values ?? {}) });
			if (pk.length === 1 && values[pk[0]] === undefined) values[pk[0]] = change.rowId;
			if (rowIdOf(pk, values) !== change.rowId)
				throw new Error(`rowId ${change.rowId} ne correspond pas aux valeurs`);
			[after] = (await tx.insert(table).values(values).returning()) as Row[];
		} else {
			if (!before) throw new Error(`${change.table}/${change.rowId} introuvable`);
			if (change.op === 'update') {
				const values = { ...(change.values ?? {}) };
				for (const k of pk)
					if (k in values && String(values[k]) !== String(before[k]))
						throw new Error('La clé primaire ne se modifie pas');
				const merged = withDerived(change.table, { ...before, ...values });
				[after] = (await tx
					.update(table)
					.set(merged)
					.where(whereRow(table, pk, change.rowId))
					.returning()) as Row[];
			} else {
				await tx.delete(table).where(whereRow(table, pk, change.rowId));
			}
		}

		const logId = await log(tx, {
			author,
			origin,
			table: change.table,
			rowId: change.rowId,
			before: before ?? null,
			after
		});
		return { logId };
	});
}

/**
 * Annule un changement en restaurant son état « avant ». Refusé s'il est déjà
 * annulé, ou s'il existe sur la même ligne un changement plus récent ni annulé, ni lui-même une annulation.
 * L'annulation est elle-même journalisée (et donc annulable).
 */
export async function undoChange(
	db: Db,
	logId: number,
	author: string
): Promise<{ ok: true } | { ok: false; reason: 'already_undone' | 'superseded' }> {
	return db.transaction(async (tx) => {
		const [orig] = await tx.select().from(changeLog).where(eq(changeLog.id, logId));
		if (!orig) throw new Error(`Changement ${logId} introuvable`);
		if (orig.undoneAt) return { ok: false, reason: 'already_undone' } as const;

		const [later] = await tx
			.select({ id: changeLog.id })
			.from(changeLog)
			.where(
				and(
					eq(changeLog.tableName, orig.tableName),
					eq(changeLog.rowId, orig.rowId),
					gt(changeLog.id, orig.id),
					isNull(changeLog.undoneAt),
					isNull(changeLog.undoOf)
				)
			)
			.limit(1);
		if (later) return { ok: false, reason: 'superseded' } as const;

		const { table, pk } = spec(orig.tableName);
		const before = (orig.before as Row | null) ?? null;
		const current = (await getRow(tx, table, pk, orig.rowId)) ?? null;

		if (before === null) {
			await tx.delete(table).where(whereRow(table, pk, orig.rowId));
		} else if (current === null) {
			await tx.insert(table).values(before);
		} else {
			await tx.update(table).set(before).where(whereRow(table, pk, orig.rowId));
		}

		await log(tx, {
			author,
			origin: orig.origin as Origin,
			table: orig.tableName,
			rowId: orig.rowId,
			before: current,
			after: before,
			undoOf: orig.id
		});
		await tx.update(changeLog).set({ undoneAt: new Date() }).where(eq(changeLog.id, logId));
		// Une annulation est en vigueur exactement quand sa cible est annulée : la
		// bascule se propage le long de la chaîne undo_of, en alternant.
		let cur = orig;
		let live = false; // en vigueur ? (état de `cur`, puis de `next`) ; `orig` vient d'être annulée
		while (cur.undoOf !== null) {
			live = !live;
			const [next] = await tx.select().from(changeLog).where(eq(changeLog.id, cur.undoOf));
			if (!next) break;
			// `next` est en vigueur exactement quand `cur` est annulé.
			await tx
				.update(changeLog)
				.set({ undoneAt: live ? null : new Date() })
				.where(eq(changeLog.id, next.id));
			cur = next;
		}
		return { ok: true } as const;
	});
}
