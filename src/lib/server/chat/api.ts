import type { Db } from '../db/client';
import { annulerGroupe } from './annuler';
import { limiteChat, MESSAGE_LIMITE, type creerLimiteur } from './limite';
import { chatBranche, NON_BRANCHE, repondre, type Deps } from './moteur';

type Limiteur = ReturnType<typeof creerLimiteur>;
const json = (corps: unknown, status: number) => Response.json(corps, { status, headers: { 'cache-control': 'no-store' } });
const sse = (e: { type: string }) => `event: ${e.type}\ndata: ${JSON.stringify(e)}\n\n`;

export const MESSAGE_MAX = 4000;

/** Corps de `POST /api/chat` : valide, vérifie les identifiants et la limite, puis relaie le flux SSE. */
export async function traiterChat(opts: {
	corps: unknown;
	ip: string;
	db: Db;
	limiteur?: Limiteur;
	deps?: Partial<Deps>;
	signal?: AbortSignal;
}): Promise<Response> {
	const c = (opts.corps ?? {}) as Record<string, unknown>;
	const message = typeof c.message === 'string' ? c.message.trim() : '';
	if (!message) return json({ erreur: 'message_vide' }, 400);
	if (message.length > MESSAGE_MAX) return json({ erreur: 'message_trop_long', message: `Le message est trop long (${MESSAGE_MAX} caractères au plus).` }, 400);
	const nom = typeof c.nom === 'string' ? c.nom.trim().slice(0, 80) : undefined;
	const conversation = typeof c.conversation === 'string' ? c.conversation.slice(0, 80) : undefined;
	const depotId = typeof c.depotId === 'string' ? c.depotId : undefined;

	const env = opts.deps?.env ?? process.env;
	if (!chatBranche(env)) return json({ erreur: 'non_branche', message: NON_BRANCHE }, 503);
	if (!(opts.limiteur ?? limiteChat).essayer(opts.ip)) return json({ erreur: 'limite', message: MESSAGE_LIMITE }, 429);

	const encodeur = new TextEncoder();
	const flux = new ReadableStream<Uint8Array>({
		async start(controller) {
			try {
				for await (const e of repondre({ message, nom, conversation, depotId }, { db: opts.db, signal: opts.signal, ...opts.deps })) controller.enqueue(encodeur.encode(sse(e)));
			} catch {
				controller.enqueue(encodeur.encode(sse({ type: 'erreur', message: 'Le chat ne répond pas pour le moment, réessayez dans un moment.' } as never)));
			}
			controller.close();
		}
	});
	return new Response(flux, {
		headers: { 'content-type': 'text/event-stream; charset=utf-8', 'cache-control': 'no-store', 'x-accel-buffering': 'no', 'x-robots-tag': 'noindex' }
	});
}

/** Corps de `POST /api/journal/annuler` : `{ logIds, nom? }`. */
export async function traiterAnnulation(corps: unknown, db: Db): Promise<Response> {
	const c = (corps ?? {}) as Record<string, unknown>;
	const ids = c.logIds;
	if (!Array.isArray(ids) || ids.length === 0 || ids.length > 50 || !ids.every((x) => Number.isSafeInteger(x) && (x as number) > 0))
		return json({ erreur: 'corps_invalide' }, 400);
	const nom = typeof c.nom === 'string' && c.nom.trim() ? c.nom.trim().slice(0, 80) : 'Anonyme';
	return json(await annulerGroupe(db, ids as number[], nom), 200);
}
