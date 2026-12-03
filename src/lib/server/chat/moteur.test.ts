import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from '../import/demo';
import { eq } from 'drizzle-orm';
import { persons } from '../db/schema';
import { jetonGroupe } from './securite';
import { creerCanUseTool, dansLeDossier, gardePreToolUse, repondre, type Evenement, type QueryFn } from './moteur';

let db: Db;
beforeEach(async () => {
	db = await createTestDb();
	await importDemo(db, canonData);
});

const ENV_JETON = { CLAUDE_CODE_OAUTH_TOKEN: 'jeton', PATH: '/bin', DATABASE_URL: 'secret', CANON_ADMIN_TOKEN: 'secret' } as NodeJS.ProcessEnv;
const collecter = async (g: AsyncGenerator<Evenement>) => {
	const out: Evenement[] = [];
	for await (const e of g) out.push(e);
	return out;
};
const delta = (text: string) => ({ type: 'stream_event', parent_tool_use_id: null, event: { type: 'content_block_delta', delta: { type: 'text_delta', text } }, session_id: 's1' });
const ok = { type: 'result', subtype: 'success', is_error: false, result: '', session_id: 's1' };

describe('moteur du chat', () => {
	it('relaie le flux texte, puis fin avec la conversation', async () => {
		const query: QueryFn = async function* () {
			yield { type: 'system', subtype: 'init', session_id: 's1' };
			yield delta('Bon');
			yield delta('jour');
			yield { type: 'assistant', session_id: 's1', message: { content: [{ type: 'text', text: 'Bonjour' }] } };
			yield ok;
		};
		const ev = await collecter(repondre({ message: 'salut' }, { db, query, env: ENV_JETON }));
		expect(ev.filter((e) => e.type === 'texte')).toEqual([
			{ type: 'texte', delta: 'Bon' },
			{ type: 'texte', delta: 'jour' }
		]);
		expect(ev.at(-1)).toMatchObject({ type: 'fin' });
	});

	it('texte du message complet quand il n’y a pas de flux ; outil relayé sans préfixe', async () => {
		const query: QueryFn = async function* () {
			yield { type: 'assistant', session_id: 's1', message: { content: [{ type: 'tool_use', name: 'mcp__archive__lire_personne', input: {} }, { type: 'text', text: 'Voilà' }] } };
			yield ok;
		};
		const ev = await collecter(repondre({ message: 'x' }, { db, query, env: ENV_JETON }));
		expect(ev.slice(0, 2)).toEqual([{ type: 'outil', nom: 'lire_personne' }, { type: 'texte', delta: 'Voilà' }]);
	});

	it('sans identifiants : erreur « pas encore branché », aucun appel', async () => {
		let appels = 0;
		const query: QueryFn = async function* () {
			appels++;
		};
		const ev = await collecter(repondre({ message: 'x' }, { db, query, env: { PATH: '/bin' } as NodeJS.ProcessEnv }));
		expect(ev).toEqual([{ type: 'erreur', message: "Le chat n'est pas encore branché." }]);
		expect(appels).toBe(0);
	});

	it('isolation : options et environnement du sous-processus', async () => {
		let opts: any;
		const query: QueryFn = async function* ({ options }) {
			opts = options;
			yield ok;
		};
		await collecter(repondre({ message: 'x' }, { db, query, env: { ...ENV_JETON, ANTHROPIC_API_KEY: 'cle', HOME: '/h', AUTRE: 'x' } }));
		expect(opts).toMatchObject({ model: 'sonnet', settingSources: [], strictMcpConfig: true, maxTurns: 12, maxBudgetUsd: 0.5, tools: [] });
		expect(opts.allowedTools).toBeUndefined();
		expect(opts.env.CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC).toBe('1');
		expect(opts.hooks.PreToolUse[0].hooks).toHaveLength(1);
		expect(opts.env.CLAUDE_CODE_OAUTH_TOKEN).toBe('jeton');
		expect(opts.env.PATH).toBe('/bin');
		expect(opts.env.HOME).toBe('/h');
		for (const k of ['ANTHROPIC_API_KEY', 'DATABASE_URL', 'CANON_ADMIN_TOKEN', 'AUTRE']) expect(opts.env[k]).toBeUndefined();
		expect(opts.env.ENABLE_CLAUDEAI_MCP_SERVERS).toBe('false');
		expect(opts.env.CLAUDE_CODE_DISABLE_AUTO_MEMORY).toBe('1');
		expect(opts.env.CLAUDE_CONFIG_DIR).toContain('canon-chat-config-');
		expect(opts.cwd).toContain('canon-chat-cwd-');
		expect(opts.mcpServers.archive.name).toBe('archive');
		expect(opts.mcpServers.depot).toBeUndefined();
	});

	it('serveur « depot » seulement avec un dépôt joint', async () => {
		let opts: any;
		const query: QueryFn = async function* ({ options }) {
			opts = options;
			yield ok;
		};
		await collecter(repondre({ message: 'x', depotIds: ['20261203-101010-abcdef'] }, { db, query, env: ENV_JETON }));
		expect(opts.mcpServers.depot.name).toBe('depot');
		await collecter(repondre({ message: 'x', depotIds: ['../etc'] }, { db, query, env: ENV_JETON }));
		expect(opts.mcpServers.depot).toBeUndefined();
	});

	it('échec d’authentification avec le jeton et une clé présente : un second appel avec la clé', async () => {
		const vus: any[] = [];
		const query: QueryFn = async function* ({ options }) {
			vus.push(options!.env);
			if (options!.env!.CLAUDE_CODE_OAUTH_TOKEN) {
				yield { type: 'assistant', session_id: 'sx', error: 'authentication_failed', message: { content: [{ type: 'text', text: 'Invalid token' }] } };
				yield { type: 'result', subtype: 'success', is_error: true, result: 'Invalid token', session_id: 'sx' };
				return;
			}
			yield delta('ok');
			yield ok;
		};
		const ev = await collecter(repondre({ message: 'x' }, { db, query, env: { ...ENV_JETON, ANTHROPIC_API_KEY: 'cle' } }));
		expect(vus).toHaveLength(2);
		expect(vus[1].ANTHROPIC_API_KEY).toBe('cle');
		expect(vus[1].CLAUDE_CODE_OAUTH_TOKEN).toBeUndefined();
		expect(ev.map((e) => e.type)).toEqual(['texte', 'fin']);
	});

	it('échec d’authentification sans clé de secours : erreur, un seul appel', async () => {
		let appels = 0;
		const query: QueryFn = async function* () {
			appels++;
			throw new Error('401 authentication_error');
		};
		const ev = await collecter(repondre({ message: 'x' }, { db, query, env: ENV_JETON }));
		expect(appels).toBe(1);
		expect(ev.at(-1)?.type).toBe('erreur');
	});

	it('reprend la conversation avec l’id de session du SDK ; expire après 24 h', async () => {
		let reprise: string | undefined;
		let n = 0;
		const query: QueryFn = async function* ({ options }) {
			reprise = options!.resume;
			yield { type: 'system', subtype: 'init', session_id: `sess-${++n}` };
			yield { type: 'result', subtype: 'success', is_error: false, result: '', session_id: `sess-${n}` };
		};
		const conversations = new Map();
		let t = 1_000;
		const deps = { db, query, env: ENV_JETON, conversations, maintenant: () => t };
		const [, f1] = [0, (await collecter(repondre({ message: 'a' }, deps))).at(-1) as any];
		expect(reprise).toBeUndefined();
		await collecter(repondre({ message: 'b', conversation: f1.conversation }, deps));
		expect(reprise).toBe('sess-1');
		t += 25 * 3600_000;
		const f3 = (await collecter(repondre({ message: 'c', conversation: f1.conversation }, deps))).at(-1) as any;
		expect(reprise).toBeUndefined();
		expect(f3.conversation).not.toBe(f1.conversation);
	});

	it('CANON_CHAT_FAUX : répond sans identifiants ; « ajoute » écrit une personne, relayée en modification', async () => {
		const env = { CANON_CHAT_FAUX: '1', PATH: '/bin', CANON_SESSION_SECRET: 'secret-de-test' } as NodeJS.ProcessEnv;
		const simple = await collecter(repondre({ message: 'bonjour' }, { db, env }));
		expect(simple.map((e) => e.type)).toEqual(['texte', 'fin']);
		const ev = await collecter(repondre({ message: 'ajoute Zoé Testeur', nom: 'Marie' }, { db, env }));
		expect(ev.map((e) => e.type)).toEqual(['outil', 'modification', 'texte', 'fin']);
		const m = ev.find((e) => e.type === 'modification') as any;
		expect(m.logIds.length).toBeGreaterThanOrEqual(1);
		expect(m.resume).toMatch(/Zoé/);
		expect(m.jeton).toBe(jetonGroupe(m.logIds, 'secret-de-test'));
		expect(m.avant).toBeUndefined();
		expect(m.apres).toMatchObject({ prenom: 'Zoé', nom: 'Testeur' });
		expect((await db.select().from(persons)).some((p) => p.given === 'Zoé')).toBe(true);
	});
});

describe('canUseTool et garde PreToolUse', () => {
	const opt = { signal: new AbortController().signal } as never;
	it('seuls les outils archive et depot passent ; Read, Bash, Write… sont refusés', async () => {
		const c = creerCanUseTool();
		for (const nom of ['mcp__archive__lire_personne', 'mcp__depot__lire_fichier']) expect((await c(nom, {}, opt))?.behavior).toBe('allow');
		for (const nom of ['Read', 'Bash', 'Write', 'Edit', 'WebFetch', 'Glob', 'mcp__autre__x']) expect((await c(nom, { file_path: '/etc/passwd' }, opt))?.behavior).toBe('deny');
	});
	it('le crochet PreToolUse applique la même liste blanche', async () => {
		const appel = (tool_name: string) => gardePreToolUse({ hook_event_name: 'PreToolUse', tool_name, tool_input: {} } as never, undefined, { signal: new AbortController().signal });
		expect(await appel('mcp__depot__lire_fichier')).toEqual({});
		expect(await appel('Read')).toMatchObject({ hookSpecificOutput: { permissionDecision: 'deny' } });
		expect(await appel('Bash')).toMatchObject({ hookSpecificOutput: { permissionDecision: 'deny' } });
	});
});

describe('garde de chemin', () => {
	let racine: string;
	let depot: string;
	let dehors: string;
	beforeEach(async () => {
		racine = await mkdtemp(join(tmpdir(), 'canon-test-'));
		depot = join(racine, 'inbox', 'd1');
		dehors = join(racine, 'secret.txt');
		await mkdir(depot, { recursive: true });
		await writeFile(join(depot, 'lettre.txt'), 'bonjour');
		await writeFile(dehors, 'secret');
	});
	afterAll(async () => {});
	it('refuse .., chemin absolu extérieur, relatif, lien ; accepte le fichier du dépôt', async () => {
		expect(await dansLeDossier(depot, join(depot, 'lettre.txt'))).toBe(true);
		expect(await dansLeDossier(depot, dehors)).toBe(false);
		expect(await dansLeDossier(depot, join(depot, '..', '..', 'secret.txt'))).toBe(false);
		expect(await dansLeDossier(depot, '/etc/passwd')).toBe(false);
		expect(await dansLeDossier(depot, 'lettre.txt')).toBe(false);
		let lien = true;
		try {
			await symlink(dehors, join(depot, 'lien.txt'), 'file');
		} catch {
			lien = false; // Windows sans droit de créer des liens
		}
		if (lien) expect(await dansLeDossier(depot, join(depot, 'lien.txt'))).toBe(false);
		await rm(racine, { recursive: true, force: true });
	});

	it('interrompu après une écriture : la carte de la modification sort quand même', async () => {
		const arret = new AbortController();
		const query: QueryFn = async function* ({ options }) {
			yield { type: 'system', subtype: 'init', session_id: 's1' };
			const outil = (options as any).mcpServers.archive.instance._registeredTools.ajouter_personne;
			await outil.handler({ prenom: 'Zoé', vivant: false, source: 'témoignage de Marie' }, {});
			arret.abort();
			throw new Error('aborted');
		};
		const ev = await collecter(repondre({ message: 'x', nom: 'Marie' }, { db, query, env: ENV_JETON, signal: arret.signal, secret: 's' }));
		expect(ev.map((e) => e.type)).toEqual(['modification']);
		expect(await db.select().from(persons).where(eq(persons.given, 'Zoé'))).toHaveLength(1);
	});

	it('le coût de chaque exécution remonte au plafond ; une bascule sur la clé compte une réponse de plus', async () => {
		const couts: number[] = [];
		let essais = 0;
		const query: QueryFn = async function* ({ options }) {
			if (options!.env!.CLAUDE_CODE_OAUTH_TOKEN) {
				yield { type: 'assistant', session_id: 'sx', error: 'authentication_failed', message: { content: [] } };
				yield { type: 'result', subtype: 'success', is_error: true, result: 'Invalid token', total_cost_usd: 0.01, session_id: 'sx' };
				return;
			}
			yield { ...ok, total_cost_usd: 0.25 };
		};
		await collecter(repondre({ message: 'x' }, { db, query, env: { ...ENV_JETON, ANTHROPIC_API_KEY: 'cle' }, surCout: (u) => couts.push(u), surEssai: () => essais++ }));
		expect(couts).toEqual([0.01, 0.25]);
		expect(essais).toBe(1);
	});
});
