import { randomUUID } from 'node:crypto';
import { mkdtempSync } from 'node:fs';
import { readdirSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { query as queryReel, type CanUseTool, type HookCallback, type Options } from '@anthropic-ai/claude-agent-sdk';
import type { Db } from '../db/client';
import { idDepotValide } from '../depot/store';
import { creerOutilsArchive, type Modification } from './outils';
import { creerServeurDepot } from './fichiers-depot';
import { CONSIGNES } from './consignes';
import { jetonGroupe, journaliser, purger } from './securite';

export { dansLeDossier } from './garde';

export type Entree = { message: string; nom?: string; conversation?: string; depotIds?: string[] };

export type Evenement =
	| { type: 'texte'; delta: string }
	| { type: 'outil'; nom: string }
	| { type: 'modification'; groupe: number; logIds: number[]; resume: string; jeton: string; avant?: Record<string, string>; apres?: Record<string, string> }
	| { type: 'note'; message: string }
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
	/** Secret de signature des jetons d'annulation ; défaut `CANON_SESSION_SECRET`. */
	secret?: string;
	signal?: AbortSignal;
	/** Appelé avec le coût (`total_cost_usd`) de chaque exécution terminée, pour le plafond du jour. */
	surCout?: (usd: number) => void;
	/** Appelé quand une seconde exécution démarre (bascule sur la clé API) : elle compte comme une réponse de plus. */
	surEssai?: () => void;
};

export const NON_BRANCHE = "Le chat n'est pas encore branché.";
const INDISPONIBLE = "Le chat ne répond pas pour le moment, réessayez dans un moment.";
const TTL_MS = 24 * 60 * 60 * 1000;
const PREFIXE_OUTILS = 'mcp__archive__';
const PREFIXE_DEPOT = 'mcp__depot__';
const AUTORISES = [PREFIXE_OUTILS, PREFIXE_DEPOT];
const ENV_PERMIS = new Set(['path', 'home', 'lang', 'tmpdir', 'temp', 'tmp', 'tz', 'systemroot']);
const UNE_HEURE = 60 * 60 * 1000;
const UN_JOUR = 24 * UNE_HEURE;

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
let dernierMenage = 0;
/** Un dossier de configuration et un dossier de travail vides, propres au processus ; les restes des processus précédents partent. */
function dossiersTemporaires() {
	if (!dossiers) {
		try {
			for (const n of readdirSync(tmpdir()))
				if (/^canon-chat-(config|cwd)-/.test(n)) {
					const p = join(tmpdir(), n);
					if (Date.now() - statSync(p).mtimeMs > UN_JOUR) rmSync(p, { recursive: true, force: true });
				}
		} catch {
			/* ménage de courtoisie */
		}
		dossiers = { config: mkdtempSync(join(tmpdir(), 'canon-chat-config-')), travail: mkdtempSync(join(tmpdir(), 'canon-chat-cwd-')) };
	}
	return dossiers;
}

/** Au plus une fois par heure : supprime les sessions et fichiers de plus de 24 h (la durée de reprise). */
export function menageTemporaire(maintenant = Date.now()) {
	if (maintenant - dernierMenage < UNE_HEURE) return;
	dernierMenage = maintenant;
	const d = dossiersTemporaires();
	void purger(d.config, UN_JOUR, maintenant);
	void purger(d.travail, UN_JOUR, maintenant);
}

/** `canUseTool` : seuls les outils du site (`archive`, `depot`) ; le reste est refusé. */
export function creerCanUseTool(): CanUseTool {
	return async (nom, input) =>
		AUTORISES.some((p) => nom.startsWith(p)) ? { behavior: 'allow', updatedInput: input } : { behavior: 'deny', message: `Outil non permis : ${nom}.` };
}

/** Seconde garde, indépendante de `canUseTool` : même liste blanche, côté crochet PreToolUse. */
export const gardePreToolUse: HookCallback = async (input) => {
	const nom = (input as { tool_name?: string }).tool_name ?? '';
	if (AUTORISES.some((p) => nom.startsWith(p))) return {};
	return { hookSpecificOutput: { hookEventName: 'PreToolUse', permissionDecision: 'deny', permissionDecisionReason: `Outil non permis : ${nom}.` } };
};

export function creerOptions(opts: {
	env: NodeJS.ProcessEnv;
	credential: Credential;
	outils: ReturnType<typeof creerOutilsArchive>;
	depotIds?: string[];
	reprise?: string;
	signal?: AbortSignal;
}): Options {
	const d = dossiersTemporaires();
	const env: Record<string, string> = {};
	// Liste blanche : rien d'autre du serveur (base, jetons, identifiants) ne passe au sous-processus.
	for (const [k, v] of Object.entries(opts.env)) if (v !== undefined && ENV_PERMIS.has(k.toLowerCase())) env[k] = v;
	env[opts.credential.nom] = opts.credential.valeur;
	env.CLAUDE_CONFIG_DIR = d.config;
	env.ENABLE_CLAUDEAI_MCP_SERVERS = 'false';
	env.CLAUDE_CODE_DISABLE_AUTO_MEMORY = '1';
	env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC = '1';
	const abort = new AbortController();
	// Déjà interrompu à la construction : l'écouteur ne se déclencherait jamais.
	if (opts.signal?.aborted) abort.abort();
	else opts.signal?.addEventListener('abort', () => abort.abort(), { once: true });
	return {
		model: 'sonnet',
		systemPrompt: CONSIGNES,
		settingSources: [],
		strictMcpConfig: true,
		maxTurns: 12,
		cwd: d.travail,
		env,
		includePartialMessages: true,
		maxBudgetUsd: 0.5,
		mcpServers: { archive: opts.outils.serveur, ...(opts.depotIds?.length ? { depot: creerServeurDepot(opts.depotIds) } : {}) },
		// Aucun outil natif : les fichiers du dépôt se lisent par l'outil `lire_fichier`, côté serveur.
		tools: [],
		disallowedTools: ['Bash', 'Read', 'Write', 'Edit', 'MultiEdit', 'NotebookEdit', 'WebFetch', 'WebSearch', 'Task', 'Agent', 'Glob', 'Grep'],
		canUseTool: creerCanUseTool(),
		hooks: { PreToolUse: [{ hooks: [gardePreToolUse] }] },
		permissionMode: 'default',
		abortController: abort,
		...(opts.reprise ? { resume: opts.reprise } : {})
	};
}

export const ERREURS_IDENTIFIANTS = new Set(['authentication_failed', 'oauth_org_not_allowed', 'billing_error', 'rate_limit', 'account_on_hold', 'verification_required', 'cloud_credential_error']);
export const TEXTE_ECHEC = /authenticat|unauthori|invalid (api )?key|invalid x-api-key|oauth|credential|\b401\b|\b403\b|quota|usage limit|rate.?limit|credit balance|billing/i;

type Modif = Modification & { groupe?: number };

/** Regroupe les écritures nouvelles : une carte par appel d'outil (`groupe`), résumé = lignes non secondaires. */
function groupes(nouvelles: Modif[], suivant: () => number, secret: string): Extract<Evenement, { type: 'modification' }>[] {
	const parGroupe = new Map<number, Modif[]>();
	for (const m of nouvelles) {
		const g = m.groupe ?? 0;
		parGroupe.set(g, [...(parGroupe.get(g) ?? []), m]);
	}
	return [...parGroupe.entries()].map(([g, liste]) => {
		const principales = liste.filter((m) => !m.secondaire);
		const logIds = liste.map((m) => m.logId);
		const diff = principales.find((m) => m.apres);
		return {
			type: 'modification' as const,
			groupe: g || suivant(),
			logIds,
			jeton: secret ? jetonGroupe(logIds, secret) : '',
			resume: (principales.length ? principales : liste).map((m) => m.resume).join(' ; '),
			...(diff?.avant ? { avant: diff.avant } : {}),
			...(diff?.apres ? { apres: diff.apres } : {})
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
				source: `témoignage de ${auteur.split(/\s+/)[0]}, ${new Date().toISOString().slice(0, 10)}`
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
	if (deps.signal?.aborted) return;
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
	const depotIds = [...new Set(entree.depotIds ?? [])].filter((id) => idDepotValide(id)).slice(0, 3);
	const secret = deps.secret ?? env.CANON_SESSION_SECRET ?? '';
	menageTemporaire();
	const essais: (Credential | null)[] = faux ? [null] : creds;

	let groupeSuivant = 1;
	const suivant = () => groupeSuivant++;

	for (let i = 0; i < essais.length; i++) {
		if (i > 0) deps.surEssai?.();
		const outils = creerOutilsArchive(deps.db, { auteur, depotIds });
		const q: QueryFn = faux ? creerFauxQuery(outils, auteur) : (deps.query ?? (queryReel as unknown as QueryFn));
		const options = creerOptions({
			env,
			credential: essais[i] ?? { nom: 'ANTHROPIC_API_KEY', valeur: 'faux' },
			outils,
			depotIds,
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
			return groupes(nouvelles, suivant, secret);
		};

		try {
			for await (const msg of q({ prompt: entree.message, options })) {
				if (typeof msg?.session_id === 'string') session = msg.session_id;
				if (msg?.type === 'result' && typeof msg.total_cost_usd === 'number') deps.surCout?.(msg.total_cost_usd);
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
						journaliser(`erreur de l'assistant (${msg.error})`);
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
					journaliser(`résultat en erreur (${msg.subtype})`, texte);
					if (TEXTE_ECHEC.test(texte)) echec = true;
					else if (msg.subtype !== 'error_max_turns') autreErreur = true;
				}
			}
		} catch (e) {
			if (deps.signal?.aborted) {
				// Interrompu : les écritures déjà faites gardent leur carte (et donc leur « Annuler »).
				for (const m of drainer()) yield m;
				return;
			}
			const texte = e instanceof Error ? e.message : String(e);
			journaliser('exception du moteur', texte);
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
