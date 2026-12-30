// Existant : src/lib/server/chat/api.ts, src/lib/server/chat/limite.ts — leur lecture du corps et leurs limites servent ici ; aucune route ne suivait une recherche longue.
import type { RequestHandler } from './$types';
import { getDb } from '../../../lib/server/db/client';
import { lireCorps } from '../../../lib/server/chat/api';
import { creerLimiteur, limiteAnnulationIp, MESSAGE_LIMITE } from '../../../lib/server/chat/limite';
import { cleIp } from '../../../lib/server/chat/securite';
import { MESSAGES, recherche, TEXTE_MAX } from '../../../lib/server/recherche/recherche';

const rep = (corps: unknown, status = 200) => Response.json(corps, { status, headers: { 'cache-control': 'no-store' } });
/** Cinq lancements par heure et par adresse. */
const lancements = creerLimiteur({ max: 5 });

async function vue(status = 200) {
	const etat = await recherche.lire(await getDb());
	const raison = recherche.refus();
	return rep({ recherche: etat, possible: raison === null, raison, message: raison ? MESSAGES[raison] : null }, status);
}

/** Où en est la recherche de la famille. */
export const GET: RequestHandler = () => vue();

/** Lance la recherche sur toute la famille. `texte` : ce que la famille sait déjà (facultatif). */
export const POST: RequestHandler = async ({ request, locals, getClientAddress }) => {
	if (!locals.session) return rep({ erreur: 'non_autorise' }, 401);
	const lu = await lireCorps(request);
	if ('reponse' in lu) return lu.reponse;
	const texte = (lu.corps as { texte?: unknown } | null)?.texte ?? '';
	if (typeof texte !== 'string' || texte.length > TEXTE_MAX) return rep({ erreur: 'texte_invalide', message: `Le texte est trop long (${TEXTE_MAX} caractères au plus).` }, 400);
	// Déjà en cours : la page montre celle-là, sans compter un lancement.
	if (recherche.refus() === 'en_cours') return vue(409);
	if (!lancements.essayer(cleIp(getClientAddress()))) return rep({ erreur: 'limite', message: 'Cinq recherches ont déjà été lancées en une heure. Réessayez plus tard.' }, 429);
	const r = recherche.lancer(texte, { db: await getDb() });
	if (r.ok || r.raison === 'en_cours') return vue(r.ok ? 202 : 409);
	return rep({ erreur: r.raison, message: MESSAGES[r.raison] }, 503);
};

/** Arrête la recherche en cours ; avec `?ajouts=<id>`, retire tout ce que cette recherche a ajouté. */
export const DELETE: RequestHandler = async ({ url, locals, getClientAddress }) => {
	if (!locals.session) return rep({ erreur: 'non_autorise' }, 401);
	const id = url.searchParams.get('ajouts');
	if (id === null) {
		recherche.arreter();
		return vue();
	}
	if (!limiteAnnulationIp.essayer(cleIp(getClientAddress()))) return rep({ erreur: 'limite', message: MESSAGE_LIMITE }, 429);
	const r = await recherche.retirer(await getDb(), id);
	return r.ok ? vue() : rep({ erreur: r.raison, message: r.message ?? 'Ces ajouts ne peuvent plus être retirés d’un coup : quelqu’un les a complétés depuis.' }, r.raison === 'introuvable' ? 404 : 409);
};
