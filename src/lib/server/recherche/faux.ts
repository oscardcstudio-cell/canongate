// Existant : src/lib/server/chat/moteur.ts, src/lib/server/recherche/outils.ts — le faux moteur du chat répond à un message ; ici il faut une suite d'étapes de recherche.
import { eq } from 'drizzle-orm';
import type { Db } from '../db/client';
import { filiations, persons } from '../db/schema';
import type { QueryFn } from '../chat/moteur';
import { clePage, type creerOutilsRecherche } from './outils';

/** Fausse recherche (CANON_CHAT_FAUX=1), pour les essais sans réseau ni clé : quelques étapes, puis deux ajouts d'essai. */
export function creerFausseRecherche(outils: ReturnType<typeof creerOutilsRecherche>['gestionnaires'], lues: Set<string>, db: Db, signal: AbortSignal): QueryFn {
	const ms = Number(process.env.CANON_RECHERCHE_FAUX_MS ?? 1500);
	const pause = () => new Promise((r) => setTimeout(r, signal.aborted ? 0 : ms));
	const outil = (name: string, input: object) => ({ type: 'assistant', message: { content: [{ type: 'tool_use', name, input }] } });
	const page = 'https://example.org/registre-d-essai';
	return async function* () {
		const morts = await db.select().from(persons).where(eq(persons.living, false));
		const enfants = new Set((await db.select().from(filiations)).map((f) => f.childId));
		const cible = morts.find((p) => !enfants.has(p.id));
		for (const query of ['registre paroissial, premier essai', 'généalogie imprimée, deuxième essai', 'inventaire des notaires, troisième essai']) {
			yield outil('WebSearch', { query });
			await pause();
			if (signal.aborted) return;
		}
		yield outil('WebFetch', { url: page });
		lues.add(clePage(new URL(page)));
		await pause();
		if (signal.aborted) return;
		if (cible) {
			const preuve = { adresse: page, source: 'Registre d’essai', citation: 'ligne écrite pour un essai' };
			await outils.ajouter_personne({ prenom: 'Essai', nom: cible.surname || 'Essai', sexe: 'F', naissance: 'avant 1600', parent_de: [cible.id], ...preuve });
			await outils.ajouter_fait({ titre: `${cible.given} signe un acte d’essai`, date: '1620', lieu: 'Lieu d’essai', personnes: [cible.id], ...preuve });
		}
		await outils.noter_piste({ texte: 'Un registre d’essai refuse les robots : à ouvrir dans un navigateur.', adresse: 'https://example.org/ferme' });
		yield { type: 'assistant', message: { content: [{ type: 'text', text: 'Ceci est une fausse recherche, écrite pour un essai.' }] } };
		yield { type: 'result', subtype: 'success', is_error: false, total_cost_usd: 0 };
	};
}
