import { eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { changeLog, persons } from '../db/schema';
import { undoChange } from '../archive/changes';

export type ResultatAnnulation = { ok: true } | { ok: false; raison: string; message?: string };

class Echec extends Error {
	constructor(
		public raison: string,
		public detail?: string
	) {
		super(raison);
	}
}

export const MESSAGE_RESERVE = 'Seul Oscar peut faire cela.';

/**
 * Annule un groupe de changements (une action du chat) en ordre inverse, dans une seule transaction :
 * au premier échec, tout est remis comme avant. Chaque ligne est revérifiée : écrite par le chat, pas
 * elle-même une annulation, et sans jamais rendre « décédée » une personne actuellement vivante.
 */
export async function annulerGroupe(db: Db, logIds: number[], auteur: string): Promise<ResultatAnnulation> {
	try {
		await db.transaction(async (tx) => {
			const t = tx as unknown as Db;
			for (const id of [...logIds].reverse()) {
				const [ligne] = await t.select().from(changeLog).where(eq(changeLog.id, id));
				if (!ligne) throw new Echec('introuvable');
				if (ligne.origin !== 'chat' || ligne.undoOf !== null) throw new Echec('non_annulable', 'Ce changement ne peut pas être annulé ici.');
				if (!ligne.undoneAt && ligne.tableName === 'persons') {
					const avant = ligne.before as { living?: boolean } | null;
					const [actuelle] = await t.select({ living: persons.living }).from(persons).where(eq(persons.id, ligne.rowId));
					if (avant && avant.living === false && actuelle?.living === true) throw new Echec('reserve', MESSAGE_RESERVE);
				}
				let r;
				try {
					r = await undoChange(t, id, auteur);
				} catch (e) {
					// 23503 : une clé étrangère retient la ligne (d'autres changements s'appuient dessus).
					const err = e as { code?: string; cause?: { code?: string }; message?: string };
					if (err?.code === '23503' || err?.cause?.code === '23503' || /foreign key/i.test(`${err?.message ?? ''} ${(err?.cause as { message?: string } | undefined)?.message ?? ''}`))
						throw new Echec('dependances', "D'autres changements en dépendent.");
					throw new Echec('introuvable');
				}
				if (!r.ok) throw new Echec(r.reason);
			}
		});
		return { ok: true };
	} catch (e) {
		if (e instanceof Echec) return { ok: false, raison: e.raison, ...(e.detail ? { message: e.detail } : {}) };
		throw e;
	}
}
