import type { Db } from '../db/client';
import { applyChange, type Change } from '../archive/changes';
import type { FactStatus } from '../db/schema';
import type { FuzzyDate } from '../../domain/fuzzy-date';
import type { ImportReport } from './report';

export type { ImportReport };

type Birth = { annee?: number; date?: string; lieu?: string; statut?: FactStatus } | null;

/** Forme de `window.CANON_DATA` (maquette/data.js). */
export type CanonData = {
	sources: Record<string, { label: string; url: string | null }>;
	persons: {
		id: string;
		prenom: string;
		nom: string;
		sexe?: string;
		vivant?: boolean;
		fonction?: string;
		note?: string;
		parents: string[];
		parentStatut?: FactStatus;
		conjoints: string[];
		sources?: string[];
		naissance?: Birth;
		deces?: Birth;
	}[];
	places: {
		id: string;
		nom: string;
		nomsHistoriques?: string[];
		lat?: number;
		lng?: number;
		type?: string;
		statut?: FactStatus;
		role?: string;
		sources?: string[];
	}[];
	residences: { personne: string; lieu: string; de: number; a: number; statut?: FactStatus }[];
	events: {
		id: string;
		annee: number;
		titre: string;
		lieu?: string;
		personnes: string[];
		statut?: FactStatus;
		source?: string;
	}[];
};

const AUTHOR = 'import-demo';
const year = (n: number): FuzzyDate => ({ kind: 'exact', from: String(n) });

/** Remplit la base avec le jeu de démo historique sourcé. Tout passe par applyChange. */
export async function importDemo(db: Db, data: CanonData): Promise<ImportReport> {
	const report: ImportReport = { persons: 0, places: 0, events: 0, warnings: [] };
	const write = (table: Change['table'], rowId: string, values: Record<string, unknown>) =>
		applyChange(db, { table, rowId, op: 'insert', values }, AUTHOR, 'import');
	const factSources: [string, string, string[] | undefined][] = [];

	for (const [id, s] of Object.entries(data.sources))
		await write('sources', id, { label: s.label, url: s.url, kind: s.url ? 'web' : 'reference' });

	for (const p of data.persons) {
		const notes = [p.fonction, p.note].filter(Boolean).join('\n');
		await write('persons', p.id, {
			given: p.prenom,
			surname: p.nom,
			sex: p.sexe === 'M' || p.sexe === 'F' ? p.sexe : '',
			living: !!p.vivant,
			notes
		});
		report.persons++;
		factSources.push(['persons', p.id, p.sources]);
	}

	for (const p of data.places) {
		await write('places', p.id, {
			name: p.nom,
			historicNames: p.nomsHistoriques ?? [],
			lat: p.lat ?? null,
			lng: p.lng ?? null,
			kind: p.type ?? ''
		});
		report.places++;
		factSources.push(['places', p.id, p.sources]);
	}

	const pairs = new Set<string>();
	for (const p of data.persons) {
		for (const parent of p.parents)
			await write('filiations', `${parent}|${p.id}`, {
				parentId: parent,
				childId: p.id,
				kind: 'naturelle',
				status: p.parentStatut ?? 'fait'
			});
		for (const other of p.conjoints) {
			const [a, b] = [p.id, other].sort();
			if (pairs.has(`${a}|${b}`)) continue;
			pairs.add(`${a}|${b}`);
			await write('unions', `union-${a}-${b}`, { aId: a, bId: b, kind: 'mariage', date: null });
		}
	}

	for (const e of data.events) {
		await write('events', e.id, {
			kind: 'evenement',
			date: year(e.annee),
			placeId: e.lieu ?? null,
			title: e.titre,
			status: e.statut ?? 'fait'
		});
		report.events++;
		for (const personId of e.personnes)
			await write('event_persons', `${e.id}|${personId}|participant`, {
				eventId: e.id,
				personId,
				role: 'participant'
			});
		factSources.push(['events', e.id, e.source ? [e.source] : []]);
	}

	for (const p of data.persons)
		for (const [kind, b, label] of [
			['naissance', p.naissance, 'Naissance'],
			['deces', p.deces, 'Décès']
		] as const) {
			const when = b?.date ?? (b?.annee !== undefined ? String(b.annee) : undefined);
			if (!b || !when) continue;
			const id = `${kind}-${p.id}`;
			await write('events', id, {
				kind,
				date: { kind: 'exact', from: when } satisfies FuzzyDate,
				placeId: b.lieu ?? null,
				title: `${label} de ${p.prenom}`,
				status: b.statut ?? 'fait'
			});
			report.events++;
			await write('event_persons', `${id}|${p.id}|sujet`, {
				eventId: id,
				personId: p.id,
				role: 'sujet'
			});
		}

	let n = 0;
	for (const r of data.residences)
		await write('residences', `res-${++n}`, {
			personId: r.personne,
			placeId: r.lieu,
			from: year(r.de),
			to: year(r.a),
			status: r.statut ?? 'fait'
		});

	for (const [table, id, ids] of factSources)
		for (const sourceId of new Set(ids ?? []))
			await write('fact_sources', `${table}|${id}|${sourceId}`, {
				factTable: table,
				factId: id,
				sourceId
			});

	return report;
}
