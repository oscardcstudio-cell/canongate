import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from '../import/demo';
import { events, factSources, filiations, persons, places, sources } from '../db/schema';
import { creerPlafond } from '../chat/plafond';
import type { QueryFn } from '../chat/moteur';
import { adressePublique, clePage, creerOutilsRecherche, type Trouvaille } from './outils';
import { avantOutil, canUseToolRecherche, creerRecherche } from './recherche';

let db: Db;
let mort: { id: string; given: string; surname: string };
beforeEach(async () => {
	db = await createTestDb();
	await importDemo(db, canonData);
	const enfants = new Set((await db.select().from(filiations)).map((f) => f.childId));
	mort = (await db.select().from(persons).where(eq(persons.living, false))).find((p) => !enfants.has(p.id))!;
});

const PAGE = 'https://exemple.fr/registre';
const preuve = { adresse: PAGE, source: 'Registre', citation: 'fils de' };
const texte = (r: { content: { text: string }[] }) => r.content[0]!.text;
const outils = (texteFamille = '', lues = [PAGE]) => {
	const vues: Trouvaille[] = [];
	const o = creerOutilsRecherche(db, { auteur: 'Recherche essai01', texte: texteFamille, lues: new Set(lues.map((u) => clePage(new URL(u)))), surTrouvaille: (t) => vues.push(t) });
	return { ...o.gestionnaires, vues };
};
const compte = async () => [(await db.select().from(persons)).length, (await db.select().from(events)).length, (await db.select().from(sources)).length, (await db.select().from(factSources)).length, (await db.select().from(filiations)).length, (await db.select().from(places)).length];

describe('adresse publique', () => {
	it('refuse le réseau interne, les adresses IP, les ports et les identifiants', () => {
		for (const u of ['http://localhost/', 'http://127.0.0.1/', 'http://[::1]/', 'http://2130706433/', 'http://base.railway.internal/', 'https://a:b@exemple.fr/', 'https://exemple.fr:5432/', 'file:///etc/passwd', 'exemple.fr', 3])
			expect(adressePublique(u), String(u)).toBeNull();
		expect(adressePublique(PAGE)?.hostname).toBe('exemple.fr');
	});
});

describe('outils de la recherche', () => {
	it('ajoute un parent nommé par une page ouverte, « non vérifié », avec sa source', async () => {
		const o = outils();
		const r = await o.ajouter_personne({ prenom: 'Guilhem', nom: mort.surname, naissance: 'avant 1600', parent_de: [mort.id], ...preuve });
		expect(r.isError, texte(r)).toBeUndefined();
		const id = o.vues[0]!.personne!;
		const [f] = await db.select().from(filiations).where(eq(filiations.parentId, id));
		expect(f).toMatchObject({ childId: mort.id, status: 'non_verifie' });
		const [s] = await db.select().from(sources).where(eq(sources.url, PAGE));
		expect(s!.label).toBe('Registre : « fils de »');
	});

	it('n’écrit rien si la page n’a pas été ouverte, si le lien manque ou si la personne peut être vivante', async () => {
		const avant = await compte();
		const o = outils();
		const base = { prenom: 'Guilhem', nom: 'Essai', ...preuve };
		for (const a of [
			{ ...base, naissance: '1600', parent_de: [mort.id], adresse: 'https://exemple.fr/autre' },
			{ ...base, naissance: '1600' },
			{ ...base, naissance: '1980', parent_de: [mort.id] },
			{ ...base, parent_de: [mort.id] },
			{ ...base, naissance: '1600', parent_de: ['inconnu'] },
			{ ...base, naissance: '1600', parent_de: [mort.id], adresse: 'famille', citation: 'absent' }
		])
			expect((await o.ajouter_personne(a)).isError).toBe(true);
		expect(await compte()).toEqual(avant);
		expect(o.vues).toEqual([]);
	});

	it('ne montre ni ne complète une personne vivante', async () => {
		await db.insert(persons).values({ id: 'p-vif', given: 'Zoé', surname: 'Vivante', living: true });
		const o = outils();
		expect(texte(await o.lire_arbre({}))).not.toContain('Zoé');
		expect((await o.ajouter_fait({ titre: 'Un fait', date: '1700', personnes: ['p-vif'], ...preuve })).isError).toBe(true);
	});

	it('prend ce que la famille a écrit comme un fait, même sur un arbre vide', async () => {
		db = await createTestDb();
		const o = outils('Mon aïeul Jean Dupré, né en 1850 à Lens.');
		const r = await o.ajouter_personne({ prenom: 'Jean', nom: 'Dupré', naissance: '1850', adresse: 'famille', source: 'famille', citation: 'Jean Dupré, né en 1850' });
		expect(r.isError, texte(r)).toBeUndefined();
		expect((await db.select().from(events))[0]).toMatchObject({ kind: 'naissance', status: 'fait' });
		expect((await db.select().from(sources))[0]).toMatchObject({ kind: 'temoignage', url: null });
	});
});

describe('gardes', () => {
	it('seuls le web public et les outils de l’arbre passent', async () => {
		const ctx = {} as Parameters<typeof canUseToolRecherche>[2];
		expect((await canUseToolRecherche('WebSearch', { query: 'x' }, ctx))!.behavior).toBe('allow');
		expect((await canUseToolRecherche('WebFetch', { url: PAGE }, ctx))!.behavior).toBe('allow');
		expect((await canUseToolRecherche('WebFetch', { url: 'http://169.254.169.254/' }, ctx))!.behavior).toBe('deny');
		expect((await canUseToolRecherche('Bash', { command: 'ls' }, ctx))!.behavior).toBe('deny');
		const h = await avantOutil({ tool_name: 'Read', tool_input: {} } as never, undefined, { signal: new AbortController().signal });
		expect(JSON.stringify(h)).toContain('deny');
	});
});

describe('déroulé', () => {
	const env = { ANTHROPIC_API_KEY: 'x', PATH: '/bin' } as NodeJS.ProcessEnv;
	const fin = { type: 'result', subtype: 'success', is_error: false, total_cost_usd: 0.4 };

	it('fausse recherche : ajouts, bilan, puis retrait complet', async () => {
		process.env.CANON_RECHERCHE_FAUX_MS = '0';
		const avant = await compte();
		const r = creerRecherche();
		expect(r.lancer('', { db, env: { CANON_CHAT_FAUX: '1' } as NodeJS.ProcessEnv, plafond: creerPlafond() }).ok).toBe(true);
		await r.attendre();
		const e = (await r.lire(db))!;
		expect(e).toMatchObject({ etat: 'finie', compte: { personnes: 1, faits: 1, pistes: 1 } });
		// Après un redémarrage, la dernière recherche se relit dans le journal.
		const neuf = creerRecherche();
		expect(await neuf.lire(db)).toMatchObject({ id: e.id, etat: 'finie', compte: { personnes: 1, faits: 1 } });
		expect(await neuf.retirer(db, e.id)).toEqual({ ok: true });
		expect(await compte()).toEqual(avant);
		expect(await neuf.retirer(db, e.id)).toMatchObject({ ok: false });
	});

	it('une seule à la fois, coût compté au plafond du jour, refus quand il est atteint', async () => {
		const plafond = creerPlafond();
		const r = creerRecherche();
		let options: { maxBudgetUsd?: number; tools?: unknown; env?: Record<string, string | undefined> } = {};
		const query: QueryFn = async function* (p) {
			options = p.options as typeof options;
			yield { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'WebSearch', input: { query: 'essai' } }] } };
			yield { type: 'assistant', message: { content: [{ type: 'text', text: 'Bilan.' }] } };
			yield { ...fin, total_cost_usd: 1.9 };
		};
		expect(r.lancer('', { db, env, plafond, query }).ok).toBe(true);
		expect(r.lancer('', { db, env, plafond, query })).toEqual({ ok: false, raison: 'en_cours' });
		await r.attendre();
		expect(await r.lire(db)).toMatchObject({ etat: 'finie', bilan: 'Bilan.', lignes: [{ genre: 'cherche', texte: 'essai' }] });
		expect(options.maxBudgetUsd).toBe(1);
		expect(options.tools).toEqual(['WebSearch', 'WebFetch']);
		expect(plafond.etat.usd).toBeCloseTo(1.9);
		expect(r.refus(env, plafond)).toBe('plafond');
	});

	it('budget atteint = fin normale ; panne = échec ; jeton refusé = un essai avec la clé', async () => {
		const jouer = async (query: QueryFn, e = env) => {
			const r = creerRecherche();
			r.lancer('', { db, env: e, plafond: creerPlafond(), query });
			await r.attendre();
			return (await r.lire(db))!.etat;
		};
		expect(await jouer(async function* () { yield { ...fin, subtype: 'error_max_budget_usd', is_error: true }; })).toBe('finie');
		expect(await jouer(async function* () { yield fin; throw new Error('panne'); })).toBe('echec');
		let essais = 0;
		expect(await jouer(async function* () { if (++essais === 1) yield { type: 'assistant', error: 'authentication_failed' }; yield fin; }, { ...env, CLAUDE_CODE_OAUTH_TOKEN: 'y' })).toBe('finie');
		expect(essais).toBe(2);
	});

	it('s’arrête à la demande et garde ce qui est trouvé', async () => {
		const r = creerRecherche();
		const query: QueryFn = async function* ({ options }) {
			yield { type: 'assistant', message: { content: [{ type: 'tool_use', name: 'WebSearch', input: { query: 'essai' } }] } };
			await new Promise((ok) => options!.abortController!.signal.addEventListener('abort', ok));
			throw new Error('aborted');
		};
		r.lancer('', { db, env, plafond: creerPlafond(), query });
		await new Promise((ok) => setTimeout(ok, 20));
		r.arreter();
		await r.attendre();
		expect(await r.lire(db)).toMatchObject({ etat: 'arretee', lignes: [{ texte: 'essai' }] });
	});

	it('non branchée, en pause', () => {
		const r = creerRecherche();
		expect(r.refus({} as NodeJS.ProcessEnv, creerPlafond())).toBe('non_branche');
		expect(r.refus({ ...env, CANON_RECHERCHE_OFF: '1' }, creerPlafond())).toBe('pause');
	});
});
