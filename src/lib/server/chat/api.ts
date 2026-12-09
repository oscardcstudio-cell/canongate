import type { Db } from '../db/client';
import { idDepotValide, lireDepot } from '../depot/store';
import { annulerGroupe } from './annuler';
import { controleurChat, MESSAGE_DEJA_EN_COURS, MESSAGE_OCCUPE, type creerControleur } from './concurrence';
import { essayerTous, limiteAnnulation, limiteAnnulationIp, limiteChat, limiteChatIp, MESSAGE_LIMITE, type creerLimiteur } from './limite';
import { plafondChat, type creerPlafond } from './plafond';
import { chatBranche, NON_BRANCHE, repondre, type Deps } from './moteur';
import { cleIp, egalConstant, jetonValide } from './securite';

type Limiteur = ReturnType<typeof creerLimiteur>;
type Controleur = ReturnType<typeof creerControleur>;
type Plafond = ReturnType<typeof creerPlafond>;
const json = (corps: unknown, status: number) => Response.json(corps, { status, headers: { 'cache-control': 'no-store' } });
const sse = (e: { type: string }) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`;

export const MESSAGE_MAX = 4000;
export const CORPS_MAX = 16 * 1024;
export const DUREE_MAX_MS = 120_000;
export const PING_MS = 15_000;

/** Cookie d'appareil : 32 caractères hexadécimaux tirés au hasard. */
export const COOKIE_APPAREIL = 'canon_appareil';
export const appareilValide = (v: unknown): v is string => typeof v === 'string' && /^[a-f0-9]{32}$/.test(v);
const TROP_LONG = { erreur: 'corps_trop_gros', message: 'La demande est trop volumineuse.' };

/** Lit le corps JSON d'une requête : refus au-delà de `max` octets (annoncés ou réellement lus), avant tout JSON.parse. */
export async function lireCorps(request: Request, max = CORPS_MAX): Promise<{ corps: unknown } | { reponse: Response }> {
	const annonce = Number(request.headers.get('content-length'));
	if (Number.isFinite(annonce) && annonce > max) return { reponse: json(TROP_LONG, 413) };
	const lecteur = request.body?.getReader();
	if (!lecteur) return { reponse: json({ erreur: 'corps_invalide' }, 400) };
	const morceaux: Uint8Array[] = [];
	let total = 0;
	for (;;) {
		const { done, value } = await lecteur.read();
		if (done) break;
		total += value.byteLength;
		if (total > max) {
			void lecteur.cancel().catch(() => {});
			return { reponse: json(TROP_LONG, 413) };
		}
		morceaux.push(value);
	}
	try {
		return { corps: JSON.parse(Buffer.concat(morceaux).toString('utf8')) };
	} catch {
		return { reponse: json({ erreur: 'corps_invalide' }, 400) };
	}
}

export const DEPOTS_MAX = 3;
const NOTE_DEPOT = "Le dépôt n'a pas pu être joint à cette conversation ; je continue sans lui.";

/** Un dépôt joint doit exister, être « nouveau » et porter la clé que le navigateur a générée à sa création. */
async function depotValide(id: unknown, cle: unknown): Promise<boolean> {
	if (typeof id !== 'string' || !idDepotValide(id) || typeof cle !== 'string' || !cle) return false;
	const d = await lireDepot(id);
	return !!d && !!d.cle && egalConstant(d.cle, cle) && d.statut === 'nouveau';
}

/** Les dépôts demandés : `depots: [{ id, cle }]` (3 au plus), ou `depotId`/`depotCle` converti en un seul. `null` = demande invalide. */
function depotsDemandes(c: Record<string, unknown>): { id: unknown; cle: unknown }[] | null {
	if (c.depots !== undefined && c.depots !== null) {
		if (!Array.isArray(c.depots) || c.depots.length > DEPOTS_MAX) return null;
		return c.depots.map((d) => ({ id: (d as Record<string, unknown> | null)?.id, cle: (d as Record<string, unknown> | null)?.cle }));
	}
	if (c.depotId === undefined || c.depotId === null || c.depotId === '') return [];
	return [{ id: c.depotId, cle: c.depotCle }];
}

async function depotsJoints(demandes: { id: unknown; cle: unknown }[]): Promise<{ ids: string[]; notes: string[] }> {
	const ids: string[] = [];
	const notes: string[] = [];
	const vus = new Set<unknown>();
	for (const d of demandes) {
		if (typeof d.id === 'string' && vus.has(d.id)) continue;
		vus.add(d.id);
		if (await depotValide(d.id, d.cle)) ids.push(d.id as string);
		else notes.push(NOTE_DEPOT);
	}
	return { ids, notes };
}

/** Corps de `POST /api/chat` : valide, vérifie identifiants, limite et concurrence, puis relaie le flux SSE. */
export async function traiterChat(opts: {
	corps: unknown;
	ip: string;
	db: Db;
	/** Appareil (cookie `canon_appareil`) ; sans lui, l'adresse tient lieu d'appareil. */
	appareil?: string;
	limiteur?: Limiteur;
	/** Plafond plus large, par adresse. */
	limiteurIp?: Limiteur;
	plafond?: Plafond;
	pingMs?: number;
	controleur?: Controleur;
	deps?: Partial<Deps>;
	signal?: AbortSignal;
	dureeMaxMs?: number;
}): Promise<Response> {
	const c = (opts.corps ?? {}) as Record<string, unknown>;
	const message = typeof c.message === 'string' ? c.message.trim() : '';
	if (!message) return json({ erreur: 'message_vide' }, 400);
	if (message.length > MESSAGE_MAX) return json({ erreur: 'message_trop_long', message: `Le message est trop long (${MESSAGE_MAX} caractères au plus).` }, 400);
	const nom = typeof c.nom === 'string' ? c.nom.trim().slice(0, 80) : undefined;
	const conversation = typeof c.conversation === 'string' ? c.conversation.slice(0, 80) : undefined;
	const demandes = depotsDemandes(c);
	if (!demandes) return json({ erreur: 'trop_de_depots', message: `Trois dépôts au plus peuvent être joints (${DEPOTS_MAX}).` }, 400);

	const env = opts.deps?.env ?? process.env;
	if (!chatBranche(env)) return json({ erreur: 'non_branche', message: NON_BRANCHE }, 503);

	const plafond = opts.plafond ?? plafondChat;
	const refus = plafond.verifier(env);
	if (refus) return json({ erreur: refus.erreur, message: refus.message }, refus.status);

	const adresse = cleIp(opts.ip);
	const cle = opts.appareil ?? adresse;
	const prise = (opts.controleur ?? controleurChat).acquerir(cle, conversation, adresse);
	if (!prise.ok) return prise.raison === 'occupe' ? json({ erreur: 'occupe', message: MESSAGE_OCCUPE }, 503) : json({ erreur: 'deja_en_cours', message: MESSAGE_DEJA_EN_COURS }, 429);
	if (!essayerTous([opts.limiteurIp ?? limiteChatIp, adresse], [opts.limiteur ?? limiteChat, cle])) {
		prise.liberer();
		return json({ erreur: 'limite', message: MESSAGE_LIMITE }, 429);
	}
	plafond.compter();

	// Le signal existe avant toute attente : un client parti pendant la lecture du dépôt arrête tout.
	const delai = AbortSignal.timeout(opts.dureeMaxMs ?? DUREE_MAX_MS);
	const arret = new AbortController(); // fermeture du flux par le client
	const signal = AbortSignal.any([delai, arret.signal, ...(opts.signal ? [opts.signal] : [])]);

	let depots: Awaited<ReturnType<typeof depotsJoints>> = { ids: [], notes: [] };
	try {
		depots = await depotsJoints(demandes);
	} catch {
		prise.liberer();
		throw new Error('lecture du dépôt');
	}
	if (signal.aborted) {
		prise.liberer();
		return new Response(null, { status: 499 });
	}

	const encodeur = new TextEncoder();
	const envoyer = (ctrl: ReadableStreamDefaultController<Uint8Array>, e: { type: string; [k: string]: unknown }) => {
		try {
			ctrl.enqueue(encodeur.encode(sse(e)));
		} catch {
			/* client parti */
		}
	};
	const flux = new ReadableStream<Uint8Array>({
		async start(ctrl) {
			// Commentaire SSE périodique : les proxys ne coupent pas un flux silencieux pendant une longue réflexion.
			const battement = setInterval(() => {
				try {
					ctrl.enqueue(encodeur.encode(': ping\n\n'));
				} catch {
					/* client parti */
				}
			}, opts.pingMs ?? PING_MS);
			try {
				for (const note of depots.notes) envoyer(ctrl, { type: 'note', message: note });
				for await (const e of repondre({ message, nom, conversation, depotIds: depots.ids }, { db: opts.db, surCout: (usd) => plafond.ajouterCout(usd), surEssai: () => plafond.compter(), ...opts.deps, signal })) envoyer(ctrl, e);
				if (delai.aborted && !opts.signal?.aborted && !arret.signal.aborted) envoyer(ctrl, { type: 'erreur', message: 'La réponse a pris trop de temps, réessayez avec une question plus courte.' });
			} catch {
				envoyer(ctrl, { type: 'erreur', message: 'Le chat ne répond pas pour le moment, réessayez dans un moment.' });
			} finally {
				clearInterval(battement);
				prise.liberer();
				try {
					ctrl.close();
				} catch {
					/* déjà fermé */
				}
			}
		},
		cancel() {
			// Le client a coupé : on interrompt l'exécution ; la place ne se libère qu'à sa fin réelle (finally de start).
			arret.abort();
		}
	});
	return new Response(flux, {
		headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no', 'x-robots-tag': 'noindex' }
	});
}

/** Corps de `POST /api/journal/annuler` : `{ logIds, jeton, nom? }`, le jeton venant de l'événement `modification`. */
export async function traiterAnnulation(corps: unknown, db: Db, opts: { ip?: string; appareil?: string; limiteur?: Limiteur; limiteurIp?: Limiteur; secret?: string } = {}): Promise<Response> {
	const secret = opts.secret ?? process.env.CANON_SESSION_SECRET;
	if (!secret) return json({ erreur: 'non_branche', message: "L'annulation n'est pas encore branchée." }, 503);
	const c = (corps ?? {}) as Record<string, unknown>;
	const ids = c.logIds;
	if (!Array.isArray(ids) || ids.length === 0 || ids.length > 50 || !ids.every((x) => Number.isSafeInteger(x) && (x as number) > 0))
		return json({ erreur: 'corps_invalide' }, 400);
	const adresse = cleIp(opts.ip ?? 'inconnue');
	if (!essayerTous([opts.limiteurIp ?? limiteAnnulationIp, adresse], [opts.limiteur ?? limiteAnnulation, opts.appareil ?? adresse])) return json({ erreur: 'limite', message: MESSAGE_LIMITE }, 429);
	if (!jetonValide(ids as number[], c.jeton, secret)) return json({ erreur: 'jeton_invalide', message: "Cette annulation n'est pas valable." }, 403);
	const nom = typeof c.nom === 'string' && c.nom.trim() ? c.nom.trim().slice(0, 80) : 'Anonyme';
	return json(await annulerGroupe(db, ids as number[], nom), 200);
}
