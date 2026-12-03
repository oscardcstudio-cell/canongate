import { describe, it, expect } from 'vitest';
import { asc, eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import { persons, changeLog } from '../db/schema';
import { applyChange, undoChange } from './changes';

async function seed() {
	const db = await createTestDb();
	await applyChange(
		db,
		{
			table: 'persons',
			rowId: 'pierre',
			op: 'insert',
			values: { id: 'pierre', given: 'Pierre', surname: 'de Canongettes de Canecaude' }
		},
		'oscar',
		'form'
	);
	return db;
}

async function given(db: Awaited<ReturnType<typeof seed>>) {
	const [row] = await db.select().from(persons).where(eq(persons.id, 'pierre'));
	return row?.given;
}

describe('applyChange', () => {
	it('journalise avant et après d’une mise à jour', async () => {
		const db = await seed();
		const { logId } = await applyChange(
			db,
			{ table: 'persons', rowId: 'pierre', op: 'update', values: { given: 'Pierre-Jean' } },
			'oscar',
			'chat'
		);
		const [log] = await db.select().from(changeLog).where(eq(changeLog.id, logId));
		expect((log.before as { given: string }).given).toBe('Pierre');
		expect((log.after as { given: string }).given).toBe('Pierre-Jean');
		expect(log.author).toBe('oscar');
		expect(log.origin).toBe('chat');
		expect(await given(db)).toBe('Pierre-Jean');
	});

	it('journalise une insertion (avant nul) et une suppression (après nul)', async () => {
		const db = await seed();
		const [ins] = await db.select().from(changeLog);
		expect(ins.before).toBeNull();
		expect((ins.after as { id: string }).id).toBe('pierre');
		const { logId } = await applyChange(
			db,
			{ table: 'persons', rowId: 'pierre', op: 'delete' },
			'oscar',
			'form'
		);
		const [del] = await db.select().from(changeLog).where(eq(changeLog.id, logId));
		expect(del.after).toBeNull();
		expect((del.before as { id: string }).id).toBe('pierre');
		expect(await given(db)).toBeUndefined();
	});

	it('refuse une mise à jour sur une ligne absente, sans rien journaliser', async () => {
		const db = await seed();
		await expect(
			applyChange(
				db,
				{ table: 'persons', rowId: 'nul', op: 'update', values: { given: 'X' } },
				'oscar',
				'form'
			)
		).rejects.toThrow();
		expect(await db.select().from(changeLog)).toHaveLength(1);
	});
});

describe('undoChange', () => {
	it('restaure la fiche et marque undone_at', async () => {
		const db = await seed();
		const { logId } = await applyChange(
			db,
			{ table: 'persons', rowId: 'pierre', op: 'update', values: { given: 'Pierre-Jean' } },
			'oscar',
			'form'
		);
		const res = await undoChange(db, logId, 'jules');
		expect(res).toEqual({ ok: true });
		expect(await given(db)).toBe('Pierre');
		const [orig] = await db.select().from(changeLog).where(eq(changeLog.id, logId));
		expect(orig.undoneAt).not.toBeNull();
		const logs = await db.select().from(changeLog).orderBy(asc(changeLog.id));
		const undoRow = logs[logs.length - 1];
		expect(undoRow.author).toBe('jules');
		expect(undoRow.origin).toBe('form');
	});

	it('refuse d’annuler deux fois', async () => {
		const db = await seed();
		const { logId } = await applyChange(
			db,
			{ table: 'persons', rowId: 'pierre', op: 'update', values: { given: 'Pierre-Jean' } },
			'oscar',
			'form'
		);
		await undoChange(db, logId, 'oscar');
		expect(await undoChange(db, logId, 'oscar')).toEqual({ ok: false, reason: 'already_undone' });
	});

	it('refuse d’annuler un changement dépassé par un plus récent', async () => {
		const db = await seed();
		const first = await applyChange(
			db,
			{ table: 'persons', rowId: 'pierre', op: 'update', values: { given: 'Pierre-Jean' } },
			'oscar',
			'form'
		);
		await applyChange(
			db,
			{ table: 'persons', rowId: 'pierre', op: 'update', values: { given: 'Jean' } },
			'oscar',
			'form'
		);
		expect(await undoChange(db, first.logId, 'oscar')).toEqual({
			ok: false,
			reason: 'superseded'
		});
		expect(await given(db)).toBe('Jean');
	});

	it('annule une insertion (supprime) puis une suppression (réinsère)', async () => {
		const db = await seed();
		const [ins] = await db.select().from(changeLog);
		expect(await undoChange(db, ins.id, 'oscar')).toEqual({ ok: true });
		expect(await given(db)).toBeUndefined();

		const db2 = await seed();
		const del = await applyChange(
			db2,
			{ table: 'persons', rowId: 'pierre', op: 'delete' },
			'oscar',
			'form'
		);
		expect(await undoChange(db2, del.logId, 'oscar')).toEqual({ ok: true });
		expect(await given(db2)).toBe('Pierre');
	});

	it('un changement annulé ou une annulation ne dépasse pas les précédents', async () => {
		const db = await seed();
		const upd = (given: string) =>
			applyChange(
				db,
				{ table: 'persons', rowId: 'pierre', op: 'update', values: { given } },
				'oscar',
				'form'
			);
		const c1 = await upd('Pierre-Jean');
		const c2 = await upd('Jean');
		expect(await undoChange(db, c1.logId, 'oscar')).toEqual({ ok: false, reason: 'superseded' });
		expect(await undoChange(db, c2.logId, 'oscar')).toEqual({ ok: true });
		expect(await undoChange(db, c1.logId, 'oscar')).toEqual({ ok: true });
		expect(await given(db)).toBe('Pierre');
	});

	it('une annulation annulée remet le changement d’origine en vigueur', async () => {
		const db = await seed();
		const upd = (given: string) =>
			applyChange(
				db,
				{ table: 'persons', rowId: 'pierre', op: 'update', values: { given } },
				'oscar',
				'form'
			);
		const c1 = await upd('Pierre-Jean');
		const c2 = await upd('Jean');
		await undoChange(db, c2.logId, 'oscar');
		const logs = await db.select().from(changeLog).orderBy(asc(changeLog.id));
		const u2 = logs[logs.length - 1];
		expect(await undoChange(db, u2.id, 'oscar')).toEqual({ ok: true });
		expect(await given(db)).toBe('Jean');
		expect(await undoChange(db, c1.logId, 'oscar')).toEqual({ ok: false, reason: 'superseded' });
		expect(await given(db)).toBe('Jean');
	});

	it('marque les lignes d’annulation par undo_of', async () => {
		const db = await seed();
		const c1 = await applyChange(
			db,
			{ table: 'persons', rowId: 'pierre', op: 'update', values: { given: 'Jean' } },
			'oscar',
			'form'
		);
		await undoChange(db, c1.logId, 'oscar');
		const logs = await db.select().from(changeLog).orderBy(asc(changeLog.id));
		expect(logs.map((l) => l.undoOf)).toEqual([null, null, c1.logId]);
	});

	it('permet d’annuler l’annulation (le journal de l’annulation compte comme changement récent)', async () => {
		const db = await seed();
		const first = await applyChange(
			db,
			{ table: 'persons', rowId: 'pierre', op: 'update', values: { given: 'Pierre-Jean' } },
			'oscar',
			'form'
		);
		await undoChange(db, first.logId, 'oscar');
		const logs = await db.select().from(changeLog).orderBy(asc(changeLog.id));
		const undoRow = logs[logs.length - 1];
		expect(await undoChange(db, undoRow.id, 'oscar')).toEqual({ ok: true });
		expect(await given(db)).toBe('Pierre-Jean');
	});
});
