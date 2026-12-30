import { and, eq, inArray } from 'drizzle-orm';
import { createSdkMcpServer, tool, type McpSdkServerConfigWithInstance } from '@anthropic-ai/claude-agent-sdk';
import { z } from 'zod';
import type { Db } from '../db/client';
import { eventPersons, events, filiations, persons, places } from '../db/schema';
import { applyChange, type Change } from '../archive/changes';
import { normalizeName } from '../archive/search';
import { borne, date, idOpaque, Refus } from '../chat/outils';
import { formatFuzzyDate, yearRange, type FuzzyDate } from '../../domain/fuzzy-date';

/** Ce que la recherche vient d'écrire, pour le fil montré à la famille. */
export type Trouvaille = { genre: 'personne' | 'fait' | 'piste'; texte: string; personne?: string; fait?: string; adresse?: string; logIds: number[] };

type Resultat = { content: { type: 'text'; text: string }[]; isError?: boolean };
type Tx = Parameters<Parameters<Db['transaction']>[0]>[0];

const refuser = (m: string): never => {
	throw new Refus(m);
};
const statutDe = (p: { famille: boolean }, deduction?: boolean) => (deduction ? ('deduction' as const) : p.famille ? ('fait' as const) : ('non_verifie' as const));
const ID = /^[a-z0-9_-]+$/;

/** Adresse d'une page publique : http(s), un vrai nom de domaine, ni adresse IP, ni réseau interne, ni identifiants. */
export function adressePublique(brut: unknown): URL | null {
	if (typeof brut !== 'string' || brut.length > 2000) return null;
	let u: URL;
	try {
		u = new URL(brut);
	} catch {
		return null;
	}
	const h = u.hostname.toLowerCase().replace(/\.$/, '');
	if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port) return null;
	if (!h.includes('.') || h.includes(':') || h.startsWith('[') || /^[\d.]+$/.test(h)) return null;
	if (/(^|\.)(localhost|local|internal|intranet|lan|home|corp|arpa|test|invalid)$/.test(h)) return null;
	return u;
}

/** Même page : sans l'ancre, ni la barre finale, ni http contre https. */
export const clePage = (u: URL) => `${u.hostname.toLowerCase().replace(/^www\./, '')}${u.pathname.replace(/\/+$/, '')}${u.search}`;

const preuve = {
	adresse: z.string().describe("L'adresse exacte de la page que tu as ouverte avec WebFetch et qui dit ce fait ; « famille » si c'est écrit dans le texte donné par la famille"),
	source: z.string().describe('Le document et où il se trouve : « Registre paroissial de Felletin, 1812 », « Généalogie X, page 12 »'),
	citation: z.string().describe('Les mots de la page qui disent ce fait, recopiés'),
	deduction: z.boolean().optional().describe('vrai si la page ne le dit pas elle-même et que tu le déduis')
};

const S = {
	lire_arbre: {},
	ajouter_personne: {
		prenom: z.string(),
		nom: z.string(),
		sexe: z.enum(['M', 'F']).optional(),
		naissance: z.string().optional().describe('1750, 1750-05-03, vers 1750, avant 1750, après 1750, entre 1750 et 1760'),
		deces: z.string().optional(),
		parent_de: z.array(z.string()).optional().describe('Identifiants des enfants déjà dans l’arbre'),
		enfant_de: z.array(z.string()).optional().describe('Identifiants des parents déjà dans l’arbre'),
		note: z.string().optional().describe('Métier, titre, en une phrase'),
		...preuve
	},
	ajouter_fait: {
		titre: z.string().describe('« Charles achète un moulin à Lens »'),
		date: z.string().describe('1750, 1750-05-03, vers 1750, avant 1750, après 1750, entre 1750 et 1760'),
		lieu: z.string().optional().describe('Nom de la commune'),
		lat: z.number().optional(),
		lng: z.number().optional(),
		personnes: z.array(z.string()).describe('Identifiants, au moins un'),
		...preuve
	},
	noter_piste: {
		texte: z.string().describe('Ce qui reste à ouvrir ou à demander, en une phrase'),
		adresse: z.string().optional()
	}
};
type Args<K extends keyof typeof S> = z.infer<z.ZodObject<(typeof S)[K]>>;

const DESCRIPTIONS: Record<keyof typeof S, string> = {
	lire_arbre: "L'arbre connu : les morts, leurs dates, leurs parents et leurs lieux. À lire en premier, et avant tout ajout.",
	ajouter_personne: 'Ajoute un parent ou un enfant de quelqu’un déjà dans l’arbre. La page doit nommer le lien de parenté.',
	ajouter_fait: 'Ajoute un fait daté (acte, achat, métier, procès, guerre) à des personnes déjà dans l’arbre.',
	noter_piste: 'Note ce que tu n’as pas pu ouvrir (site fermé aux robots, connexion, acte non numérisé) ou un homonyme à départager.'
};

/** Outils de la recherche : lire l'arbre des morts, y ajouter ce qu'une page ouverte affirme. Aucun outil ne modifie l'existant. */
export function creerOutilsRecherche(db: Db, opts: { auteur: string; texte?: string; lues: Set<string>; surTrouvaille: (t: Trouvaille) => void }) {
	/** Une source ne compte que si la page a été ouverte pendant cette recherche. */
	function verifierPreuve(a: { adresse: string; source: string; citation: string }): { url: string | null; label: string; famille: boolean } {
		if (a.adresse === 'famille') {
			// Ce que la famille a écrit en lançant la recherche : vrai, à condition d'y être mot pour mot.
			const cite = normalizeName(borne('la citation', a.citation, 400));
			if (!cite || !normalizeName(opts.texte ?? '').includes(cite)) refuser('Ces mots ne sont pas dans le texte de la famille : recopiez-les exactement.');
			return { url: null, label: `Mémoire de la famille, ${new Date().toISOString().slice(0, 10)}`, famille: true };
		}
		const u = adressePublique(a.adresse) ?? refuser('Adresse invalide : donnez l’adresse complète de la page publique.');
		if (!opts.lues.has(clePage(u!))) refuser('Cette page n’a pas été ouverte : ouvrez-la avec WebFetch, vérifiez que le fait y est, puis recommencez.');
		const source = borne('la source', a.source, 200);
		const citation = borne('la citation', a.citation, 400);
		if (!source || !citation) refuser('La source et la citation sont obligatoires.');
		return { url: u!.href, famille: false, label: `${source} : « ${citation.replace(/^[«"\s]+|[»"\s]+$/g, '')} »` };
	}

	function contexte(tx: Tx) {
		const q = tx as unknown as Db;
		const logIds: number[] = [];
		const ecrire = async (c: Change) => {
			logIds.push((await applyChange(q, c, opts.auteur, 'chat')).logId);
		};
		let sourceId: string | null = null;
		const lier = (p: { url: string | null; label: string; famille: boolean }) => async (factTable: string, factId: string) => {
			if (!sourceId) {
				sourceId = idOpaque('s');
				await ecrire({ table: 'sources', rowId: sourceId, op: 'insert', values: { id: sourceId, label: p.label, url: p.url, kind: p.famille ? 'temoignage' : 'web' } });
			}
			await ecrire({ table: 'fact_sources', rowId: `${factTable}|${factId}|${sourceId}`, op: 'insert', values: { factTable, factId, sourceId } });
		};
		/** Des morts déjà dans l'arbre ; un vivant n'est ni complété ni confirmé. */
		const morts = async (ids: string[] | undefined) => {
			const uniques = [...new Set(ids ?? [])];
			if (uniques.length > 20) refuser('Trop de personnes : 20 au plus.');
			if (uniques.some((i) => !ID.test(i))) refuser('Identifiant invalide : prenez ceux que donne lire_arbre.');
			const rows = uniques.length ? await q.select().from(persons).where(inArray(persons.id, uniques)) : [];
			if (rows.filter((p) => !p.living).length !== uniques.length) refuser('Personne introuvable : prenez les identifiants que donne lire_arbre.');
			return uniques.map((i) => rows.find((p) => p.id === i)!);
		};
		return { q, logIds, ecrire, lier, morts };
	}
	type Ctx = ReturnType<typeof contexte>;

	const rendre =
		<A>(f: (a: A) => Promise<string>) =>
		async (a: A): Promise<Resultat> => {
			try {
				return { content: [{ type: 'text', text: await f(a) }] };
			} catch (e) {
				if (!(e instanceof Refus)) console.error('[recherche/outils]', e);
				return { content: [{ type: 'text', text: e instanceof Refus ? e.message : 'L’écriture a échoué, rien n’a été ajouté.' }], isError: true };
			}
		};
	const ecriture = <A>(f: (a: A, c: Ctx) => Promise<{ reponse: string; trouvaille: Omit<Trouvaille, 'logIds'> }>) =>
		rendre(async (a: A) => {
			const { r, logIds } = await db.transaction(async (tx) => {
				const c = contexte(tx);
				return { r: await f(a, c), logIds: c.logIds };
			});
			opts.surTrouvaille({ ...r.trouvaille, logIds });
			return r.reponse;
		});

	const gestionnaires = {
		lire_arbre: rendre(async (_: Args<'lire_arbre'>) => {
			const [ps, fil, evs, evp, pls] = await Promise.all([
				db.select().from(persons).where(eq(persons.living, false)),
				db.select().from(filiations),
				db.select().from(events),
				db.select().from(eventPersons),
				db.select().from(places)
			]);
			if (!ps.length) return 'L’arbre est vide.';
			const connus = new Set(ps.map((p) => p.id));
			const lieux = new Map(pls.map((l) => [l.id, l.name]));
			return ps
				.map((p) => {
					const siens = evs.filter((e) => evp.some((x) => x.eventId === e.id && x.personId === p.id));
					const vital = (k: string) => siens.find((e) => e.kind === k && e.date && evp.some((x) => x.eventId === e.id && x.personId === p.id && x.role === 'sujet'));
					const [n, d] = [vital('naissance'), vital('deces')];
					const parents = fil.filter((f) => f.childId === p.id && connus.has(f.parentId)).map((f) => f.parentId);
					const ou = [...new Set(siens.map((e) => lieux.get(e.placeId ?? '')).filter(Boolean))].slice(0, 4);
					return [
						p.id,
						`${p.given} ${p.surname}`.trim(),
						n?.date ? `né(e) ${formatFuzzyDate(n.date)}` : '',
						d?.date ? `mort(e) ${formatFuzzyDate(d.date)}` : '',
						parents.length ? `parents : ${parents.join(', ')}` : 'parents inconnus',
						ou.length ? `lieux : ${ou.join(', ')}` : ''
					]
						.filter(Boolean)
						.join(' | ');
				})
				.join('\n');
		}),

		ajouter_personne: ecriture(async (a: Args<'ajouter_personne'>, c) => {
			const p = verifierPreuve(a);
			const prenom = borne('le prénom', a.prenom, 200);
			const nom = borne('le nom', a.nom, 200);
			if (!prenom || !nom) refuser('Le prénom et le nom sont obligatoires.');
			const naissance = date('la naissance', a.naissance);
			const deces = date('le décès', a.deces);
			const limite = new Date().getFullYear() - 100;
			// Jamais un vivant : il faut une mort datée, ou une naissance d'il y a plus de cent ans.
			if (!deces && !(naissance && yearRange(naissance)[1] <= limite)) refuser('Peut-être une personne vivante : il faut une date de décès, ou une naissance d’il y a plus de cent ans.');
			const enfants = await c.morts(a.parent_de);
			const parents = await c.morts(a.enfant_de);
			if (!enfants.length && !parents.length && !p.famille) {
				const [un] = await c.q.select({ id: persons.id }).from(persons).limit(1);
				if (un) refuser('Le même nom ne suffit pas : donnez le parent ou l’enfant que la page nomme, sinon notez une piste.');
			}
			for (const e of enfants) {
				const deja = await c.q.select().from(filiations).where(eq(filiations.childId, e.id));
				if (deja.length >= 2) refuser(`${e.given} a déjà ses deux parents dans l’arbre.`);
			}
			const nu = normalizeName(`${prenom} ${nom}`);
			for (const x of await c.q.select().from(persons).where(eq(persons.living, false))) {
				if (normalizeName(`${x.given} ${x.surname}`) !== nu) continue;
				const [n] = await c.q
					.select({ date: events.date })
					.from(events)
					.innerJoin(eventPersons, eq(eventPersons.eventId, events.id))
					.where(and(eq(events.kind, 'naissance'), eq(eventPersons.personId, x.id)));
				if (!n?.date || !naissance || Math.abs(yearRange(n.date)[0] - yearRange(naissance)[0]) <= 3) refuser(`Déjà dans l’arbre : ${x.id}.`);
			}
			const statut = statutDe(p, a.deduction);
			const id = idOpaque('p');
			const complet = `${prenom} ${nom}`;
			const lier = c.lier(p);
			await c.ecrire({ table: 'persons', rowId: id, op: 'insert', values: { id, given: prenom, surname: nom, sex: a.sexe ?? '', living: false, notes: borne('la note', a.note, 1000) } });
			await lier('persons', id);
			for (const [kind, d, titre] of [
				['naissance', naissance, `Naissance de ${complet}`],
				['deces', deces, `Décès de ${complet}`]
			] as [string, FuzzyDate | null, string][]) {
				if (!d) continue;
				const eid = `${kind}-${id}`;
				await c.ecrire({ table: 'events', rowId: eid, op: 'insert', values: { id: eid, kind, date: d, placeId: null, title: titre, status: statut } });
				await c.ecrire({ table: 'event_persons', rowId: `${eid}|${id}|sujet`, op: 'insert', values: { eventId: eid, personId: id, role: 'sujet' } });
				await lier('events', eid);
			}
			for (const [parentId, childId] of [...enfants.map((e) => [id, e.id]), ...parents.map((x) => [x.id, id])] as [string, string][]) {
				await c.ecrire({ table: 'filiations', rowId: `${parentId}|${childId}`, op: 'insert', values: { parentId, childId, kind: 'naturelle', status: statut } });
				await lier('filiations', `${parentId}:${childId}`);
			}
			const dates = [naissance, deces].map((d) => (d ? formatFuzzyDate(d) : '')).filter(Boolean).join(' – ');
			return { reponse: `Ajouté : ${complet} (${id}).`, trouvaille: { genre: 'personne', texte: `${complet}${dates ? `, ${dates}` : ''}`, personne: id, ...(p.url ? { adresse: p.url } : {}) } };
		}),

		ajouter_fait: ecriture(async (a: Args<'ajouter_fait'>, c) => {
			const p = verifierPreuve(a);
			const titre = borne('le titre', a.titre, 300);
			if (!titre) refuser('Le titre est obligatoire.');
			const pers = await c.morts(a.personnes);
			if (!pers.length) refuser('Donnez au moins une personne de l’arbre.');
			const d = date('le fait', a.date) ?? refuser('Il faut une date, même approchée (« vers 1750 ») : sans elle le fait ne se place nulle part. Sinon, notez une piste.');
			const nomLieu = borne('le lieu', a.lieu, 200);
			let placeId: string | null = null;
			if (nomLieu) {
				const nu = normalizeName(nomLieu);
				placeId = (await c.q.select().from(places)).find((l) => normalizeName(l.name) === nu)?.id ?? null;
				const situe = a.lat !== undefined && a.lng !== undefined && Math.abs(a.lat) <= 90 && Math.abs(a.lng) <= 180;
				if (!placeId) {
					placeId = idOpaque('l');
					await c.ecrire({ table: 'places', rowId: placeId, op: 'insert', values: { id: placeId, name: nomLieu, lat: situe ? a.lat : null, lng: situe ? a.lng : null, kind: 'ville' } });
				}
			}
			const id = idOpaque('e');
			await c.ecrire({ table: 'events', rowId: id, op: 'insert', values: { id, kind: 'evenement', date: d, placeId, title: titre, status: statutDe(p, a.deduction) } });
			for (const x of pers) await c.ecrire({ table: 'event_persons', rowId: `${id}|${x.id}|participant`, op: 'insert', values: { eventId: id, personId: x.id, role: 'participant' } });
			await c.lier(p)('events', id);
			return { reponse: `Fait ajouté (${id}).`, trouvaille: { genre: 'fait', texte: `${titre}, ${formatFuzzyDate(d!)}`, personne: pers[0]!.id, fait: id, ...(p.url ? { adresse: p.url } : {}) } };
		}),

		noter_piste: rendre(async (a: Args<'noter_piste'>) => {
			const texte = borne('la piste', a.texte, 300);
			if (!texte) refuser('Dites ce qui reste à ouvrir.');
			const u = a.adresse ? adressePublique(a.adresse) : null;
			opts.surTrouvaille({ genre: 'piste', texte, ...(u ? { adresse: u.href } : {}), logIds: [] });
			return 'Noté.';
		})
	};

	const serveur: McpSdkServerConfigWithInstance = createSdkMcpServer({
		name: 'arbre',
		tools: (Object.keys(S) as (keyof typeof S)[]).map((k) => tool(k, DESCRIPTIONS[k], S[k], (async (args: unknown) => (gestionnaires[k] as (a: unknown) => Promise<Resultat>)(args)) as never))
	});
	return { serveur, gestionnaires };
}
