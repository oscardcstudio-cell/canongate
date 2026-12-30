import type { Db } from '../db/client';
import {
	documentLinks,
	documents,
	eventPersons,
	events,
	factSources,
	filiations,
	objets,
	persons,
	places,
	recits,
	residences,
	sources,
	unions,
	type FactStatus
} from '../db/schema';
import type { FuzzyDate } from '../../domain/fuzzy-date';
import { generations } from '../../domain/fiche';
import { estMasquee, masquageActif, voitTout, type Viewer } from '../../domain/visibility';
import { loadCanonData } from '../import/load-canon-data';
import { typeEnLigne } from '../documents/fichier';

type Moment = { annee: number; date?: string; lieu?: string; statut: FactStatus };

/** Forme de `window.CANON_DATA` (maquette/data.js), telle que la lit la maquette. */
export type CanonData = {
	sources: Record<string, { label: string; url: string | null }>;
	persons: {
		id: string;
		prenom: string;
		nom: string;
		sexe: string;
		generation?: number;
		vivant?: boolean;
		placeholder?: boolean;
		fonction?: string;
		note?: string;
		actif?: { annee: number };
		parents: string[];
		parentStatut?: FactStatus;
		conjoints: string[];
		statut: FactStatus;
		sources: string[];
		naissance: Moment | null;
		deces: Moment | null;
		inconnus: string[];
	}[];
	places: {
		id: string;
		nom: string;
		nomsHistoriques?: string[];
		lat?: number;
		lng?: number;
		type: string;
		statut: FactStatus;
		periode?: string;
		role?: string;
		sources: string[];
	}[];
	residences: { personne: string; lieu: string; de: number; a: number; statut: FactStatus }[];
	events: {
		id: string;
		annee: number;
		titre: string;
		lieu?: string;
		personnes: string[];
		statut: FactStatus;
		source?: string;
	}[];
	monde: unknown[];
	documents: unknown[];
	blason: unknown;
	/** Objets de famille : ceux de data.js, puis ceux de la base (remplacés par id). */
	objets?: unknown[];
	/** Source qui nomme les parents d'une personne, par identifiant (data.js). */
	preuves?: Record<string, { source: string; texte: string }>;
	/** Mêmes noms sans lien établi (data.js). */
	homonymes?: unknown[];
	/** Récits privés (parlent de vivants), au format de `CANON_RECITS.recits` ; absents si le masquage des vivants est actif pour ce visiteur. */
	recits?: unknown[];
};

/* data.js complet : mêmes champs que la sortie, mais tout est optionnel. */
type Statique = Partial<{
	[K in keyof CanonData]: CanonData[K] extends (infer U)[] ? Partial<U>[] : CanonData[K];
}> & { persons?: Record<string, any>[]; places?: Record<string, any>[] };

const ID_SAIN = /^[a-z0-9_-]+$/;
const STATUTS: FactStatus[] = ['fait', 'deduction', 'non_verifie', 'legende', 'temoignage'];
/** Un statut inconnu n'est pas présenté comme un fait : il devient « non vérifié ». */
const statutSain = (s: unknown): FactStatus => (STATUTS.includes(s as FactStatus) ? (s as FactStatus) : 'non_verifie');
const urlSure = (u: string | null): string | null => (u && /^https?:\/\//i.test(u) ? u : null);

const annee = (d: FuzzyDate | null | undefined): number | null => (d ? Number(d.from.slice(0, 4)) : null);

/** Index d'un identifiant dans la liste de data.js, pour garder l'ordre d'origine (les nouveaux passent après). */
const rangDans = (ids: string[]) => {
	const m = new Map(ids.map((id, i) => [id, i]));
	return (id: string) => m.get(id) ?? Infinity;
};
const parRang = (rang: (id: string) => number) => (a: string, b: string) => rang(a) - rang(b) || a.localeCompare(b);

/**
 * La base, au format de `window.CANON_DATA` : la maquette affiche ce qui est en base.
 * Ce que la base ne stocke pas (monde, blason, documents d'exemple, `inconnus`, `actif`, repères de lieu,
 * statut global d'une personne) vient de `maquette/data.js`, rattaché par identifiant ; la base l'emporte sur le reste.
 * Un vivant que le visiteur ne voit pas en entier sort en prénom seul : sans nom, notes, dates, résidences ni événements.
 */
export async function exportCanonData(
	db: Db,
	viewer: Viewer,
	statique: Statique = loadCanonData() as unknown as Statique
): Promise<CanonData> {
	const [ps0, fil0, uns0, pls0, evs0, evp0, res0, fs0, srcs0, rec0, obj0, doc0, lien0] = await Promise.all([
		db.select().from(persons),
		db.select().from(filiations),
		db.select().from(unions),
		db.select().from(places),
		db.select().from(events),
		db.select().from(eventPersons),
		db.select().from(residences),
		db.select().from(factSources),
		db.select().from(sources),
		db.select().from(recits),
		db.select().from(objets),
		db.select().from(documents),
		db.select().from(documentLinks)
	]);

	// Les identifiants finissent dans des attributs HTML (href, data-*) : tout ce qui sort de [a-z0-9_-] est écarté, avec ses références.
	const sain = (id: string | null | undefined): boolean => id == null || ID_SAIN.test(id);
	const ps = ps0.filter((p) => sain(p.id));
	const pls = pls0.filter((p) => sain(p.id));
	const srcs = srcs0.filter((x) => sain(x.id));
	const idsP = new Set(ps.map((p) => p.id));
	const idsL = new Set(pls.map((p) => p.id));
	const idsS = new Set(srcs.map((x) => x.id));
	const evs = evs0.filter((e) => sain(e.id));
	const fil = fil0.filter((f) => idsP.has(f.parentId) && idsP.has(f.childId));
	const uns = uns0.filter((u) => idsP.has(u.aId) && idsP.has(u.bId));
	const evp = evp0.filter((x) => idsP.has(x.personId) && evs.some((e) => e.id === x.eventId));
	const res = res0.filter((r) => idsP.has(r.personId) && idsL.has(r.placeId));
	const fs = fs0.filter((f) => idsS.has(f.sourceId) && sain(f.factId));

	const sPers = new Map((statique.persons ?? []).map((p) => [p.id as string, p]));
	const sLieux = new Map((statique.places ?? []).map((p) => [p.id as string, p]));
	const gen = generations(
		ps.map((p) => p.id),
		fil,
		uns
	);
	const masquee = new Map(ps.map((p) => [p.id, estMasquee(p, viewer)]));

	const sourcesDe = (table: string, id: string, ordre: string[] = []) =>
		fs
			.filter((f) => f.factTable === table && f.factId === id)
			.map((f) => f.sourceId)
			.sort(parRang(rangDans(ordre)));

	const vital = (personId: string, kind: string): Moment | null => {
		const ev = evs.find(
			(e) => e.kind === kind && evp.some((x) => x.eventId === e.id && x.personId === personId && x.role === 'sujet')
		);
		if (!ev?.date) return null;
		const m: Moment = { annee: annee(ev.date)!, statut: statutSain(ev.status) };
		if (ev.date.from.length > 4) m.date = ev.date.from;
		if (ev.placeId && idsL.has(ev.placeId)) m.lieu = ev.placeId;
		return m;
	};

	const rangP = rangDans((statique.persons ?? []).map((p) => p.id as string));
	const outPersons: CanonData['persons'] = ps
		.map((p) => {
			const s = sPers.get(p.id) ?? {};
			const cache = masquee.get(p.id)!;
			const parentsRows = fil.filter((f) => f.childId === p.id);
			const parents = parentsRows.map((f) => f.parentId).sort(parRang(rangDans(s.parents ?? [])));
			const conjoints = uns
				.filter((u) => u.aId === p.id || u.bId === p.id)
				.map((u) => (u.aId === p.id ? u.bId : u.aId))
				.sort(parRang(rangDans(s.conjoints ?? [])));
			const hors = parentsRows.find((f) => f.status !== 'fait');
			const o: CanonData['persons'][number] = {
				id: p.id,
				prenom: p.given,
				nom: cache ? '' : p.surname,
				sexe: p.sex || s.sexe || '?',
				parents,
				conjoints,
				// Hors de data.js (recherche, chat, import), une personne vaut ce que valent ses dates.
				statut: statutSain(s.statut ?? (cache ? undefined : (vital(p.id, 'naissance') ?? vital(p.id, 'deces'))?.statut) ?? 'fait'),
				sources: cache ? [] : sourcesDe('persons', p.id, s.sources),
				naissance: cache ? null : vital(p.id, 'naissance'),
				deces: cache ? null : vital(p.id, 'deces'),
				inconnus: s.inconnus ?? []
			};
			if (gen.has(p.id)) o.generation = gen.get(p.id);
			if (p.living) o.vivant = true;
			// L'emplacement vide cède la place dès que la ligne n'est plus celle de data.js (import privé, chat, formulaire).
			if (s.placeholder && p.given === s.prenom && p.surname === s.nom) o.placeholder = true;
			if (hors) o.parentStatut = statutSain(hors.status);
			if (!cache) {
				if (s.actif) o.actif = s.actif;
				// Inverse de l'import : notes = fonction puis note, séparées par un saut de ligne.
				const [premier, ...reste] = p.notes.split('\n').filter(Boolean);
				if (premier !== undefined) {
					const noteSeule = reste.length === 0 && s.fonction === undefined && s.note !== undefined;
					if (noteSeule) o.note = premier;
					else {
						o.fonction = premier;
						if (reste.length) o.note = reste.join('\n');
					}
				}
			}
			return o;
		})
		.sort((a, b) => rangP(a.id) - rangP(b.id) || (a.generation ?? 0) - (b.generation ?? 0) || a.id.localeCompare(b.id));

	const rangL = rangDans((statique.places ?? []).map((p) => p.id as string));
	const outPlaces: CanonData['places'] = pls
		.map((l) => {
			const s = sLieux.get(l.id) ?? {};
			const o: CanonData['places'][number] = {
				id: l.id,
				nom: l.name,
				type: l.kind,
				statut: statutSain(s.statut ?? 'non_verifie'),
				sources: sourcesDe('places', l.id, s.sources)
			};
			if (l.historicNames.length) o.nomsHistoriques = l.historicNames;
			if (l.lat !== null) o.lat = l.lat;
			if (l.lng !== null) o.lng = l.lng;
			if (s.periode) o.periode = s.periode;
			if (s.role) o.role = s.role;
			return o;
		})
		.sort((a, b) => rangL(a.id) - rangL(b.id) || a.nom.localeCompare(b.nom, 'fr'));

	const rangE = rangDans((statique.events ?? []).map((e) => e.id as string));
	const outEvents: CanonData['events'] = evs
		.filter((e) => e.kind === 'evenement' && e.date)
		.map((e) => {
			const personnes = evp.filter((x) => x.eventId === e.id).map((x) => x.personId);
			return { e, personnes };
		})
		// Un événement qui touche un vivant masqué disparaît : titre, date et lieu le nommeraient.
		.filter(({ personnes }) => !personnes.some((id) => masquee.get(id)))
		.map(({ e, personnes }) => {
			const o: CanonData['events'][number] = {
				id: e.id,
				annee: annee(e.date)!,
				titre: e.title,
				personnes: personnes.sort(parRang(rangDans(((statique.events ?? []).find((x) => x.id === e.id)?.personnes as string[]) ?? []))),
				statut: statutSain(e.status)
			};
			if (e.placeId && idsL.has(e.placeId)) o.lieu = e.placeId;
			const source = sourcesDe('events', e.id)[0];
			if (source) o.source = source;
			return o;
		})
		.sort((a, b) => rangE(a.id) - rangE(b.id) || a.annee - b.annee || a.id.localeCompare(b.id));

	const outResidences: CanonData['residences'] = res
		.filter((r) => !masquee.get(r.personId) && r.from)
		.map((r) => {
			const de = annee(r.from)!;
			return {
				personne: r.personId,
				lieu: r.placeId,
				de,
				a: annee(r.to) ?? Math.max(de, new Date().getFullYear()),
				statut: statutSain(r.status)
			};
		})
		.sort((a, b) => a.de - b.de || a.personne.localeCompare(b.personne));

	// Une source ne sort que si un fait visible la cite : le libellé d'une source déposée par le chat peut nommer son auteur.
	const citees = new Set<string>();
	for (const p of outPersons) for (const id of p.sources) citees.add(id);
	for (const l of outPlaces) for (const id of l.sources) citees.add(id);
	for (const e of outEvents) for (const id of sourcesDe('events', e.id)) citees.add(id);
	for (const r of res.filter((r) => !masquee.get(r.personId) && r.from)) for (const id of sourcesDe('residences', r.id)) citees.add(id);
	for (const d of (statique.documents ?? []) as { source?: unknown }[]) if (typeof d?.source === 'string') citees.add(d.source);
	for (const k of Object.values(statique.preuves ?? {})) if (typeof k?.source === 'string') citees.add(k.source);

	// Objets : ceux de data.js, puis ceux de la base, sous la même garde que les récits privés.
	const cacherPrive = masquageActif() && !voitTout(viewer);
	const objetsBase = cacherPrive ? [] : obj0.filter((o) => sain(o.id)).sort((a, b) => a.id.localeCompare(b.id));
	const remplaces = new Set(objetsBase.map((o) => o.id));
	const outObjets = [...(statique.objets ?? []).filter((o) => !remplaces.has((o as { id?: string })?.id ?? '')), ...objetsBase.map((o) => o.data)];
	for (const o of [...outObjets, ...(statique.homonymes ?? [])] as { sources?: unknown[]; parcours?: { source?: unknown }[] }[]) {
		for (const id of o.sources ?? []) if (typeof id === 'string') citees.add(id);
		for (const m of o.parcours ?? []) if (typeof m?.source === 'string') citees.add(m.source);
	}

	// Documents de la base : seulement les validés, avec leur fichier ; un même id remplace celui de data.js (la photo qu'on cherchait).
	// Un document lié à un vivant masqué ne sort pas : jugé sur tous les liens, y compris ceux dont l'identifiant est écarté plus haut.
	const masques = new Set(ps0.filter((p) => estMasquee(p, viewer)).map((p) => p.id));
	const docsBase = doc0
		.filter((d) => sain(d.id) && (d.status as string) === 'valide')
		.map((d) => ({ d, liens: lien0.filter((l) => l.documentId === d.id) }))
		.filter(({ liens }) => !liens.some((l) => l.targetTable === 'persons' && masques.has(l.targetId)))
		.filter(({ liens }) => !cacherPrive || !liens.some((l) => l.targetTable === 'objets' && obj0.some((o) => o.id === l.targetId)))
		.map(({ d, liens }) => {
			const vers = (table: string) => liens.filter((l) => l.targetTable === table).map((l) => l.targetId).sort();
			const mime = typeEnLigne(d.storageKey);
			return {
				id: d.id,
				titre: d.title,
				type: d.kind,
				annee: annee(d.date),
				personnes: vers('persons').filter((id) => idsP.has(id)),
				lieux: vers('places').filter((id) => idsL.has(id)),
				objets: vers('objets').filter(sain),
				depose_par: d.uploadedBy,
				statut: 'valide',
				...(d.transcript ? { legende: d.transcript } : {}),
				...(d.storageKey ? { fichier: `/documents/${d.id}/fichier`, ...(mime ? { mime } : {}) } : {})
			};
		})
		.sort((a, b) => (a.annee ?? 9999) - (b.annee ?? 9999) || a.id.localeCompare(b.id));
	const idsDocs = new Set(docsBase.map((d) => d.id));
	const outDocuments = [...docsBase, ...(statique.documents ?? []).filter((d) => !idsDocs.has((d as { id?: string })?.id ?? ''))];

	// Récits privés : ils ne sortent que si le masquage le permet, et leurs sources avec eux.
	const outRecits = cacherPrive ? [] : rec0.filter((r) => sain(r.id)).map((r) => r.data);
	for (const r of outRecits as { sections?: { source?: unknown }[] }[])
		for (const sec of r.sections ?? []) if (typeof sec?.source === 'string') citees.add(sec.source);

	return {
		sources: Object.fromEntries(
			[...srcs]
				.filter((s) => citees.has(s.id))
				.sort((a, b) => a.id.localeCompare(b.id))
				.map((s) => [s.id, { label: s.label, url: urlSure(s.url) }])
		),
		persons: outPersons,
		places: outPlaces,
		residences: outResidences,
		events: outEvents,
		monde: statique.monde ?? [],
		documents: outDocuments,
		blason: statique.blason ?? { actuel: '', primitif: '', devise: null },
		objets: outObjets,
		preuves: (statique.preuves ?? {}) as CanonData['preuves'],
		homonymes: statique.homonymes ?? [],
		// Un récit privé parle de vivants : si le masquage est actif et que le visiteur ne voit pas tout, aucun n'est envoyé.
		recits: outRecits
	};
}
