import { and, asc, eq, inArray } from 'drizzle-orm';
import type { Db } from '../db/client';
import {
	eventPersons,
	events,
	factSources,
	filiations,
	persons,
	places,
	residences,
	sources,
	unions,
	type FactStatus
} from '../db/schema';
import { formatFuzzyDate, sortKey, yearRange, type FuzzyDate } from '../../domain/fuzzy-date';
import { generations, knowledgeGaps } from '../../domain/fiche';
import { presentPerson, titreEvenementVisible, type Viewer } from '../../domain/visibility';

export type Source = { id: string; label: string; url: string | null };
export type PlaceRef = { id: string; name: string };
export type PersonRef = { id: string; name: string; years: string; status?: FactStatus };

export type Moment = {
	/** Identifiant de l'événement (`naissance-<id>`, `deces-<id>`) : sert à rattacher un dépôt. */
	id: string;
	date: string;
	place: PlaceRef | null;
	status: FactStatus;
};

export type ChronoItem = {
	key: string;
	sort: number;
	date: string;
	kind: 'residence' | 'event';
	label: string;
	place: PlaceRef | null;
	status: FactStatus;
};

export type PersonFiche = {
	id: string;
	name: string;
	given: string;
	surname: string;
	living: boolean;
	generation: number;
	notes: string;
	birth: Moment | null;
	death: Moment | null;
	chrono: ChronoItem[];
	family: { relation: string; person: PersonRef }[];
	places: PlaceRef[];
	sources: Source[];
	gaps: string[];
};

export type PlaceFiche = {
	id: string;
	name: string;
	historicNames: string[];
	kind: string;
	period: string | null;
	residents: { person: PersonRef; period: string; status: FactStatus }[];
	events: { id: string; date: string; title: string; status: FactStatus; people: PersonRef[] }[];
	sources: Source[];
};

export type IndexEntry = { id: string; name: string; generation?: number };

const dateText = (d: FuzzyDate | null | undefined) => (d ? formatFuzzyDate(d) : '');

async function sourcesOf(db: Db, table: string, id: string): Promise<Source[]> {
	return db
		.select({ id: sources.id, label: sources.label, url: sources.url })
		.from(factSources)
		.innerJoin(sources, eq(sources.id, factSources.sourceId))
		.where(and(eq(factSources.factTable, table), eq(factSources.factId, id)))
		.orderBy(asc(sources.label));
}

/** Années « 1730 – 1801 » à partir des événements de naissance et de décès. */
function lifeYears(birth: FuzzyDate | undefined, death: FuzzyDate | undefined): string {
	const y = (d: FuzzyDate | undefined) => (d ? String(yearRange(d)[0]) : '');
	if (birth && death) return `${y(birth)} – ${y(death)}`;
	if (birth) return `né en ${y(birth)}`;
	if (death) return `mort en ${y(death)}`;
	return 'dates inconnues';
}

type Lite = { id: string; given: string; surname: string; sex: string; living: boolean };

/** Naissance et décès de chacun : événements dont la personne est « sujet ». */
async function vitalEvents(db: Db, ids: string[]) {
	if (!ids.length) return [];
	return db
		.select({
			id: events.id,
			personId: eventPersons.personId,
			kind: events.kind,
			date: events.date,
			placeId: events.placeId,
			status: events.status
		})
		.from(eventPersons)
		.innerJoin(events, eq(events.id, eventPersons.eventId))
		.where(
			and(
				inArray(eventPersons.personId, ids),
				eq(eventPersons.role, 'sujet'),
				inArray(events.kind, ['naissance', 'deces'])
			)
		);
}

export async function listIndex(db: Db, viewer: Viewer = null): Promise<{ persons: IndexEntry[]; places: IndexEntry[] }> {
	const [ps, fs, us, pl] = await Promise.all([
		db.select().from(persons),
		db.select().from(filiations),
		db.select().from(unions),
		db.select().from(places).orderBy(asc(places.name))
	]);
	const gen = generations(
		ps.map((p) => p.id),
		fs,
		us
	);
	return {
		persons: ps
			.map((p) => ({ id: p.id, name: presentPerson(p, viewer).name, generation: gen.get(p.id) }))
			.sort(
				(a, b) => a.generation! - b.generation! || a.name.localeCompare(b.name, 'fr')
			),
		places: pl.map((p) => ({ id: p.id, name: p.name }))
	};
}

export async function loadPerson(db: Db, id: string, viewer: Viewer = null): Promise<PersonFiche | null> {
	const [me] = await db.select().from(persons).where(eq(persons.id, id));
	if (!me) return null;

	const [allPersons, allFil, allUnions, pls] = await Promise.all([
		db.select().from(persons),
		db.select().from(filiations),
		db.select().from(unions),
		db.select().from(places)
	]);
	const byId = new Map<string, Lite>(allPersons.map((p) => [p.id, p]));
	const placeRef = (pid: string | null): PlaceRef | null => {
		const p = pls.find((x) => x.id === pid);
		return p ? { id: p.id, name: p.name } : null;
	};
	const gen = generations(
		allPersons.map((p) => p.id),
		allFil,
		allUnions
	);

	const parentsIds = allFil.filter((f) => f.childId === id);
	const childrenIds = allFil.filter((f) => f.parentId === id);
	const spouseIds = allUnions
		.filter((u) => u.aId === id || u.bId === id)
		.map((u) => (u.aId === id ? u.bId : u.aId));
	const siblingIds = [
		...new Set(
			allFil
				.filter((f) => parentsIds.some((p) => p.parentId === f.parentId) && f.childId !== id)
				.map((f) => f.childId)
		)
	];
	const relatives = [
		...new Set([...parentsIds.map((f) => f.parentId), ...childrenIds.map((f) => f.childId), ...spouseIds, ...siblingIds])
	];
	const vitals = await vitalEvents(db, [id, ...relatives]);
	const lifeOf = (pid: string) => {
		const b = vitals.find((v) => v.personId === pid && v.kind === 'naissance')?.date ?? undefined;
		const d = vitals.find((v) => v.personId === pid && v.kind === 'deces')?.date ?? undefined;
		return lifeYears(b, d);
	};
	const ref = (pid: string, status?: FactStatus): PersonRef => {
		const p = byId.get(pid)!;
		const m = presentPerson(p, viewer);
		return { id: pid, name: m.name, years: p.living ? 'vivant' : lifeOf(pid), status };
	};
	const feminine = (pid: string) => byId.get(pid)?.sex === 'F';
	const family: PersonFiche['family'] = [
		...parentsIds.map((f) => ({ relation: 'Parent', person: ref(f.parentId, f.status) })),
		...spouseIds.map((s) => ({ relation: feminine(s) ? 'Conjointe' : 'Conjoint', person: ref(s) })),
		...siblingIds.map((s) => ({ relation: feminine(s) ? 'Sœur' : 'Frère', person: ref(s) })),
		...childrenIds.map((f) => ({ relation: 'Enfant', person: ref(f.childId, f.status) }))
	];

	const moi = presentPerson(me, viewer);
	if (moi.masquee) {
		// Un vivant sur le site ouvert : le prénom et la place dans la famille, rien d'autre.
		return {
			id,
			name: moi.name,
			given: me.given,
			surname: '',
			living: true,
			generation: gen.get(id) ?? 1,
			notes: '',
			birth: null,
			death: null,
			chrono: [],
			family,
			places: [],
			sources: [],
			gaps: []
		};
	}

	const moment = (kind: string): Moment | null => {
		const v = vitals.find((x) => x.personId === id && x.kind === kind);
		if (!v?.date) return null;
		return { id: v.id, date: dateText(v.date), place: placeRef(v.placeId), status: v.status };
	};
	const birth = moment('naissance');
	const death = moment('deces');

	const res = await db.select().from(residences).where(eq(residences.personId, id));
	const evs = await db
		.select({ e: events })
		.from(eventPersons)
		.innerJoin(events, eq(events.id, eventPersons.eventId))
		.where(and(eq(eventPersons.personId, id), eq(events.kind, 'evenement')));

	const evIds = evs.map(({ e }) => e.id);
	const partRows = evIds.length
		? await db
				.select({ eventId: eventPersons.eventId, living: persons.living })
				.from(eventPersons)
				.innerJoin(persons, eq(persons.id, eventPersons.personId))
				.where(inArray(eventPersons.eventId, evIds))
		: [];
	const participantsOf = new Map<string, { living: boolean }[]>();
	for (const r of partRows) participantsOf.set(r.eventId, [...(participantsOf.get(r.eventId) ?? []), { living: r.living }]);

	const chrono: ChronoItem[] = [
		...res.map((r) => ({
			key: r.id,
			sort: r.from ? sortKey(r.from) : 0,
			date: [r.from, r.to].every(Boolean) ? `${dateText(r.from)} – ${dateText(r.to)}` : dateText(r.from ?? r.to),
			kind: 'residence' as const,
			label: 'Vit à',
			place: placeRef(r.placeId),
			status: r.status
		})),
		...evs.map(({ e }) => {
			// Un événement partagé avec un vivant ne le nomme pas : libellé générique, sans date ni lieu.
			const t = titreEvenementVisible(e, participantsOf.get(e.id) ?? [], viewer);
			return {
				key: e.id,
				sort: t.masque ? 0 : e.date ? sortKey(e.date) : 0,
				date: t.masque ? '' : dateText(e.date),
				kind: 'event' as const,
				label: t.title,
				place: t.masque ? null : placeRef(e.placeId),
				status: e.status
			};
		})
	].sort((a, b) => a.sort - b.sort);

	const seen = new Set<string>();
	const myPlaces: PlaceRef[] = [];
	for (const p of [...chrono.map((c) => c.place), birth?.place ?? null, death?.place ?? null])
		if (p && !seen.has(p.id)) {
			seen.add(p.id);
			myPlaces.push(p);
		}

	return {
		id,
		name: moi.name,
		given: me.given,
		surname: moi.surname,
		living: me.living,
		generation: gen.get(id) ?? 1,
		notes: me.notes,
		birth,
		death,
		chrono,
		family,
		places: myPlaces,
		sources: await sourcesOf(db, 'persons', id),
		gaps: knowledgeGaps({
			living: me.living,
			sex: me.sex,
			hasPortrait: !!me.portraitDocId,
			hasParents: parentsIds.length > 0,
			hasSpouse: spouseIds.length > 0,
			birth: birth && { hasPlace: !!birth.place, status: birth.status },
			death: death && { hasPlace: !!death.place, status: death.status }
		})
	};
}

export async function loadPlace(db: Db, id: string, viewer: Viewer = null): Promise<PlaceFiche | null> {
	const [pl] = await db.select().from(places).where(eq(places.id, id));
	if (!pl) return null;

	const resAll = await db.select().from(residences).where(eq(residences.placeId, id));
	const evsAll = await db.select().from(events).where(and(eq(events.placeId, id), eq(events.kind, 'evenement')));
	const evPeopleAll = evsAll.length
		? await db.select().from(eventPersons).where(inArray(eventPersons.eventId, evsAll.map((e) => e.id)))
		: [];
	const ids = [...new Set([...resAll.map((r) => r.personId), ...evPeopleAll.map((e) => e.personId)])];
	const people = ids.length ? await db.select().from(persons).where(inArray(persons.id, ids)) : [];
	// Un vivant n'a ni résidence ni événement publics : ils disparaissent de la fiche du lieu.
	const masquee = (pid: string) => {
		const p = people.find((x) => x.id === pid);
		return !p || presentPerson(p, viewer).masquee;
	};
	const res = resAll.filter((r) => !masquee(r.personId));
	const evs = evsAll.filter((e) => !evPeopleAll.some((x) => x.eventId === e.id && masquee(x.personId)));
	const evPeople = evPeopleAll.filter((x) => evs.some((e) => e.id === x.eventId));
	const vitals = await vitalEvents(db, ids);
	const ref = (pid: string): PersonRef => {
		const p = people.find((x) => x.id === pid)!;
		const b = vitals.find((v) => v.personId === pid && v.kind === 'naissance')?.date ?? undefined;
		const d = vitals.find((v) => v.personId === pid && v.kind === 'deces')?.date ?? undefined;
		return { id: pid, name: presentPerson(p, viewer).name, years: p.living ? 'vivant' : lifeYears(b, d) };
	};

	const span = res.flatMap((r) => [r.from, r.to].filter((x): x is FuzzyDate => !!x).map(yearRange)).flat();
	return {
		id,
		name: pl.name,
		historicNames: pl.historicNames,
		kind: pl.kind,
		period: span.length ? `${Math.min(...span)} – ${Math.max(...span)}` : null,
		residents: res
			.map((r) => ({ r, key: r.from ? sortKey(r.from) : 0 }))
			.sort((a, b) => a.key - b.key)
			.map(({ r }) => ({
				person: ref(r.personId),
				period: [r.from, r.to].every(Boolean) ? `${dateText(r.from)} – ${dateText(r.to)}` : dateText(r.from ?? r.to),
				status: r.status
			})),
		events: evs
			.map((e) => ({
				id: e.id,
				key: e.date ? sortKey(e.date) : 0,
				date: dateText(e.date),
				title: e.title,
				status: e.status,
				people: evPeople.filter((x) => x.eventId === e.id).map((x) => ref(x.personId))
			}))
			.sort((a, b) => a.key - b.key),
		sources: await sourcesOf(db, 'places', id)
	};
}
