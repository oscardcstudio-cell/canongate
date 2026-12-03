import { randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { lstat, realpath } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { isAbsolute, join, relative, resolve, sep } from 'node:path';
import { query as queryReel, type CanUseTool, type Options } from '@anthropic-ai/claude-agent-sdk';
import type { Db } from '../db/client';
import { inboxDir } from '../depot/store';
import { creerOutilsArchive, type Modification } from './outils';
import { CONSIGNES } from './consignes';

export type Entree = { message: string; nom?: string; conversation?: string; depotId?: string };

export type Evenement =
	| { type: 'texte'; delta: string }
	| { type: 'outil'; nom: string }
	| { type: 'modification'; groupe: number; logIds: number[]; resume: string }
	| { type: 'fin'; conversation: string }
	| { type: 'erreur'; message: string };

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type QueryFn = (params: { prompt: string; options?: Options }) => AsyncIterable<any>;

export type Deps = {
	db: Db;
	query?: QueryFn;
	/** Lu à chaque appel (jamais figé à l'import). */
	env?: NodeJS.ProcessEnv;
	conversations?: Map<string, { session: string; expire: number }>;
	maintenant?: () => number;
	/** Dossier des dépôts ; défaut `inboxDir()`. */
	dossierDepots?: string;
	signal?: AbortSignal;
};

export const NON_BRANCHE = "Le chat n'est pas encore branché.";
const INDISPONIBLE = "Le chat ne répond pas pour le moment, réessayez dans un moment.";
const TTL_MS = 24 * 60 * 60 * 1000;
const PREFIXE_OUTILS = 'mcp__archive__';
const ID_DEPOT = /^[A-Za-z0-9_-]{1,80}$/;

const conversationsParDefaut = new Map<string, { session: string; expire: number }>();

type Credential = { nom: 'CLAUDE_CODE_OAUTH_TOKEN' | 'ANTHROPIC_API_KEY'; valeur: string };

/** Jeton d'abonnement d'abord, clé API ensuite (lus à l'appel). */
export function identifiants(env: NodeJS.ProcessEnv = process.env): Credential[] {
	const liste: Credential[] = [];
	const jeton = env.CLAUDE_CODE_OAUTH_TOKEN?.trim();
	const cle = env.ANTHROPIC_API_KEY?.trim();
	if (jeton) liste.push({ nom: 'CLAUDE_CODE_OAUTH_TOKEN', valeur: jeton });
	if (cle) liste.push({ nom: 'ANTHROPIC_API_KEY', valeur: cle });
	return liste;
}

export const chatFaux = (env: NodeJS.ProcessEnv = process.env) => env.CANON_CHAT_FAUX === '1';
export const chatBranche = (env: NodeJS.ProcessEnv = process.env) => chatFaux(env) || identifiants(env).length > 0;

let dossiers: { config: string; travail: string } | undefined;
/** Un dossier de configuration et un dossier de travail vides, propres au processus. */
function dossiersTemporaires() {
	dossiers ??= {
		config: mkdtempSync(join(tmpdir(), 'canon-chat-config-')),
		travail: mkdtempSync(join(tmpdir(), 'canon-chat-cwd-'))
	};
	return dossiers;
}

const egaux = (a: string, b: string) => (process.platform === 'win32' ? a.toLowerCase() === b.toLowerCase() : a === b);

/** Vrai seulement si `fichier` est dans `dossier`, sans « .. » ni lien symbolique, chemins réels vérifiés. */
export async function dansLeDossier(dossier: string, fichier: unknown): Promise<boolean> {
	if (typeof fichier !== 'string' || !fichier || fichier.includes('\0') || !isAbsolute(fichier)) return false;
	const base = resolve(dossier);
	const cible = resolve(fichier);
	const rel = relative(base, cible);
	if (!rel || rel.startsWith('..') || isAbsolute(rel)) return false;
	try {
		// Aucun composant sous le dossier ne doit être un lien.
		let courant = base;
		for (const part of rel.split(sep)) {
			courant = join(courant, part);
			if ((await lstat(courant)).isSymbolicLink()) return false;
		}
		const reelBase = await realpath(base);
		const reel = await realpath(cible);
		return egaux(reel, join(reelBase, rel));
	} catch {
		return false;
	}
}

/** `canUseTool` : outils du site, et Read dans le seul dossier du dépôt joint ; tout le reste refusé. */
export function creerCanUseTool(dossierDepot: string | null): CanUseTool {
	return async (nom, input) => {
		if (nom.startsWith(PREFIXE_OUTILS)) return { behavior: 'allow', updatedInput: input };
		if (nom === 'Read' && dossierDepot && (await dansLeDossier(dossierDepot, input?.file_path)))
			return { behavior: 'allow', updatedInput: input };
		return { behavior: 'deny', message: nom === 'Read' ? 'Lecture refusée : seuls les fichiers du dépôt joint se lisent.' : `Outil non permis : ${nom}.` };
	};
}

export function creerOptions(opts: {
	env: NodeJS.ProcessEnv;
	credential: Credential;
	outils: ReturnType<typeof creerOutilsArchive>;
	dossierDepot: string | null;
	reprise?: string;
	signal?: AbortSignal;
}): Options {
	const d = dossiersTemporaires();
	const env: Record<string, string> = {};
	for (const [k, v] of Object.entries(opts.env)) {
		// Rien du serveur (base, jetons d'administration, identifiants) ne passe au sous-processus.
		if (v === undefined || k === 'CLAUDE_CODE_OAUTH_TOKEN' || k === 'ANTHROPIC_API_KEY' || k === 'DATABASE_URL' || k.startsWith('CANON_')) continue;
		env[k] = v;
	}
	env[opts.credential.nom] = opts.credential.valeur;
	env.CLAUDE_CONFIG_DIR = d.config;
	env.ENABLE_CLAUDEAI_MCP_SERVERS = 'false';
	env.CLAUDE_CODE_DISABLE_AUTO_MEMORY = '1';
	const abort = new AbortController();
	opts.signal?.addEventListener('abort', () => abort.abort(), { once: true });
	return {
		model: 'sonnet',
		systemPrompt: CONSIGNES,
		settingSources: [],
		strictMcpConfig: true,
		maxTurns: 12,
		cwd: d.travail,
		env,
		includePartialMessages: true,
		mcpServers: { archive: opts.outils.serveur },
		// Read n'est pas pré-autorisé : il passe par canUseTool, qui vérifie le chemin.
		tools: ['Read'],
		allowedTools: [`${PREFIXE_OUTILS}*`],
		disallowedTools: ['Bash', 'Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'WebFetch', 'WebSearch', 'Task', 'Agent', 'Glob', 'Grep'],
		canUseTool: creerCanUseTool(opts.dossierDepot),
		permissionMode: 'default',
		abortController: abort,
		...(opts.reprise ? { resume: opts.reprise } : {})
	};
}

const ERREURS_IDENTIFIANTS = new Set(['authentication_failed', 'oauth_org_not_allowed', 'billing_error', 'rate_limit', 'account_on_hold', 'verification_required', 'cloud_credential_error']);
const TEXTE_ECHEC = /authenticat|unauthori|invalid (api )?key|invalid x-api-key|oauth|credential|\b401\b|\b403\b|quota|usage limit|rate.?limit|credit balance|billing/i;

type Modif = Modification & { groupe?: number };

/** Regroupe les écritures nouvelles : une carte par appel d'outil (`groupe`), résumé = lignes non secondaires. */
function groupes(nouvelles: Modif[], suivant: () => number): Extract<Evenement, { type: 'modification' }>[] {
	const parGroupe = new Map<number, Modif[]>();
	for (const m of nouvelles) {
		const g = m.groupe ?? 0;
		parGroupe.set(g, [...(parGroupe.get(g) ?? []), m]);
	}
	return [...parGroupe.entries()].map(([g, liste]) => {
		const principales = liste.filter((m) => !m.secondaire);
		return {
			type: 'modification' as const,
			groupe: g || suivant(),
			logIds: liste.map((m) => m.logId),
			resume: (principales.length ? principales : liste).map((m) => m.resume).join(' ; ')
		};
	});
}

/** Faux moteur pour les essais de bout en bout (CANON_CHAT_FAUX=1) : répond court, et sur « ajoute » écrit une personne. */
export function creerFauxQuery(outils: ReturnType<typeof creerOutilsArchive>, auteur: string): QueryFn {
	return async function* ({ prompt }) {
		const session = 'faux-' + randomUUID();
		yield { type: 'system', subtype: 'init', session_id: session };
		const m = /ajoute\s+([^\s,.]+)(?:\s+([^\s,.]+))?/i.exec(prompt);
		if (m) {
			const args = {
				prenom: m[1]!,
				nom: m[2],
				vivant: false,
				source: `témoignage de ${auteur}, ${new Date().toISOString().slice(0, 10)}`
			};
			yield { type: 'assistant', session_id: session, message: { content: [{ type: 'tool_use', id: 'faux-1', name: `${PREFIXE_OUTILS}ajouter_personne`, input: args }] } };
			const r = await outils.gestionnaires.ajouter_personne(args);
			yield { type: 'user', session_id: session, message: { content: [{ type: 'tool_result', tool_use_id: 'faux-1', content: r.content, is_error: !!r.isError }] } };
			yield { type: 'assistant', session_id: session, message: { content: [{ type: 'text', text: r.isError ? "Je n'ai pas pu l'enregistrer." : `C'est noté : ${m[1]}${m[2] ? ' ' + m[2] : ''} est ajouté(e).` }] } };
		} else {
			yield { type: 'assistant', session_id: session, message: { content: [{ type: 'text', text: 'Bonjour, je suis là pour aider à raconter l’histoire de la famille.' }] } };
		}
		yield { type: 'result', subtype: 'success', is_error: false, result: '', session_id: session };
	};
}

export async function* repondre(entree: Entree, deps: Deps): AsyncGenerator<Evenement> {
	const env = deps.env ?? process.env;
	const maintenant = deps.maintenant ?? Date.now;
	const conversations = deps.conversations ?? conversationsParDefaut;
	const faux = chatFaux(env);
	const creds = identifiants(env);
	if (!faux && creds.length === 0) {
		yield { type: 'erreur', message: NON_BRANCHE };
		return;
	}

	for (const [id, c] of conversations) if (c.expire <= maintenant()) conversations.delete(id);
	const connue = entree.conversation ? conversations.get(entree.conversation) : undefined;
	const conversation = connue && entree.conversation ? entree.conversation : randomUUID();
	const sessionInitiale = connue?.session;
	let session = sessionInitiale;

	const auteur = (entree.nom ?? '').trim() || 'Anonyme';
	const depotId = entree.depotId && ID_DEPOT.test(entree.depotId) ? entree.depotId : undefined;
	const dossierDepot = depotId ? join(deps.dossierDepots ?? inboxDir(), depotId) : null;
	const essais: (Credential | null)[] = faux ? [null] : creds;

	let groupeSuivant = 1;
	const suivant = () => groupeSuivant++;

	for (let i = 0; i < essais.length; i++) {
		const outils = creerOutilsArchive(deps.db, { auteur, depotId });
		const q: QueryFn = faux ? creerFauxQuery(outils, auteur) : (deps.query ?? (queryReel as unknown as QueryFn));
		const options = creerOptions({
			env,
			credential: essais[i] ?? { nom: 'ANTHROPIC_API_KEY', valeur: 'faux' },
			outils,
			dossierDepot,
			reprise: session,
			signal: deps.signal
		});
		session = sessionInitiale;
		let curseur = 0;
		let autreErreur = false;
		let emis = 0;
		let echec = false;
		let flux = false;
		const drainer = () => {
			const nouvelles = outils.modifications.slice(curseur) as Modif[];
			curseur = outils.modifications.length;
			return groupes(nouvelles, suivant);
		};

		try {
			for await (const msg of q({ prompt: entree.message, options })) {
				if (typeof msg?.session_id === 'string') session = msg.session_id;
				if (echec) continue;
				if (msg.type === 'stream_event') {
					const ev = msg.event;
					if (!msg.parent_tool_use_id && ev?.type === 'content_block_delta' && ev.delta?.type === 'text_delta' && ev.delta.text) {
						flux = true;
						emis++;
						yield { type: 'texte', delta: ev.delta.text };
					}
				} else if (msg.type === 'assistant') {
					if (msg.error) {
						if (ERREURS_IDENTIFIANTS.has(msg.error)) {
							echec = true;
							continue;
						}
					}
					for (const b of msg.message?.content ?? []) {
						if (b.type === 'text' && b.text && !flux) {
							emis++;
							yield { type: 'texte', delta: b.text };
						} else if (b.type === 'tool_use') {
							emis++;
							yield { type: 'outil', nom: String(b.name).replace(PREFIXE_OUTILS, '') };
						}
					}
					flux = false;
				} else if (msg.type === 'user') {
					for (const e of drainer()) {
						emis++;
						yield e;
					}
				} else if (msg.type === 'result' && msg.is_error) {
					const texte = [msg.result, ...(msg.errors ?? [])].filter(Boolean).join(' ');
					if (TEXTE_ECHEC.test(texte)) echec = true;
					else if (msg.subtype !== 'error_max_turns') autreErreur = true;
				}
			}
		} catch (e) {
			if (deps.signal?.aborted) return;
			const texte = e instanceof Error ? e.message : String(e);
			if (!TEXTE_ECHEC.test(texte) || emis > 0) {
				for (const m of drainer()) yield m;
				yield { type: 'erreur', message: INDISPONIBLE };
				return;
			}
			echec = true;
		}

		for (const m of drainer()) yield m;
		if (autreErreur) {
			yield { type: 'erreur', message: INDISPONIBLE };
			return;
		}
		if (!echec) {
			conversations.set(conversation, { session: session ?? conversation, expire: maintenant() + TTL_MS });
			yield { type: 'fin', conversation };
			return;
		}
		if (emis > 0 || i === essais.length - 1) {
			yield { type: 'erreur', message: INDISPONIBLE };
			return;
		}
		// Échec d'identifiant avec le jeton, une clé existe : un seul nouvel essai, avec la clé.
	}
}
