import type { Db } from '../db/client';
import { undoChange } from '../archive/changes';

export type ResultatAnnulation = { ok: true } | { ok: false; raison: string };

class Echec extends Error {
	constructor(public raison: string) {
		super(raison);
	}
}

/**
 * Annule un groupe de changements (une action du chat) en ordre inverse, dans une seule transaction :
 * au premier échec, tout est remis comme avant.
 */
export async function annulerGroupe(db: Db, logIds: number[], auteur: string): Promise<ResultatAnnulation> {
	try {
		await db.transaction(async (tx) => {
			for (const id of [...logIds].reverse()) {
				let r;
				try {
					r = await undoChange(tx as unknown as Db, id, auteur);
				} catch {
					throw new Echec('introuvable');
				}
				if (!r.ok) throw new Echec(r.reason);
			}
		});
		return { ok: true };
	} catch (e) {
		if (e instanceof Echec) return { ok: false, raison: e.raison };
		throw e;
	}
}
