import {
	pgTable,
	text,
	boolean,
	integer,
	real,
	jsonb,
	serial,
	timestamp,
	primaryKey
} from 'drizzle-orm/pg-core';
import type { FuzzyDate } from '../../domain/fuzzy-date';

/** Statut de tout fait : fait | deduction | non_verifie | legende | temoignage. */
export type FactStatus = 'fait' | 'deduction' | 'non_verifie' | 'legende' | 'temoignage';

export const persons = pgTable('persons', {
	id: text('id').primaryKey(),
	given: text('given').notNull(),
	surname: text('surname').notNull(),
	nameVariants: text('name_variants').array().notNull().default([]),
	sex: text('sex').notNull().default(''),
	living: boolean('living').notNull().default(false),
	portraitDocId: text('portrait_doc_id'),
	notes: text('notes').notNull().default(''),
	/** Clé de recherche normalisée (voir archive/search.ts), remplie par applyChange. */
	searchKey: text('search_key').notNull().default(''),
	/** Identifiant dans le fichier GEDCOM d'origine (`@I1@`) ; sert à ne pas importer deux fois. */
	externalId: text('external_id').unique()
});

export const unions = pgTable('unions', {
	id: text('id').primaryKey(),
	aId: text('a_id')
		.notNull()
		.references(() => persons.id),
	bId: text('b_id')
		.notNull()
		.references(() => persons.id),
	kind: text('kind').notNull(),
	date: jsonb('date').$type<FuzzyDate>()
});

export const filiations = pgTable(
	'filiations',
	{
		parentId: text('parent_id')
			.notNull()
			.references(() => persons.id),
		childId: text('child_id')
			.notNull()
			.references(() => persons.id),
		kind: text('kind').notNull(),
		status: text('status').$type<FactStatus>().notNull()
	},
	(t) => [primaryKey({ columns: [t.parentId, t.childId] })]
);

export const places = pgTable('places', {
	id: text('id').primaryKey(),
	name: text('name').notNull(),
	historicNames: text('historic_names').array().notNull().default([]),
	lat: real('lat'),
	lng: real('lng'),
	kind: text('kind').notNull().default(''),
	/** Clé stable d'un lieu importé (nom normalisé) ; sert à ne pas le créer deux fois. */
	externalId: text('external_id').unique()
});

export const events = pgTable('events', {
	id: text('id').primaryKey(),
	kind: text('kind').notNull(),
	date: jsonb('date').$type<FuzzyDate>(),
	placeId: text('place_id').references(() => places.id),
	title: text('title').notNull(),
	status: text('status').$type<FactStatus>().notNull()
});

export const eventPersons = pgTable(
	'event_persons',
	{
		eventId: text('event_id')
			.notNull()
			.references(() => events.id),
		personId: text('person_id')
			.notNull()
			.references(() => persons.id),
		role: text('role').notNull()
	},
	(t) => [primaryKey({ columns: [t.eventId, t.personId, t.role] })]
);

export const sources = pgTable('sources', {
	id: text('id').primaryKey(),
	label: text('label').notNull(),
	url: text('url'),
	kind: text('kind').notNull()
});

export const factSources = pgTable(
	'fact_sources',
	{
		factTable: text('fact_table').notNull(),
		factId: text('fact_id').notNull(),
		sourceId: text('source_id')
			.notNull()
			.references(() => sources.id)
	},
	(t) => [primaryKey({ columns: [t.factTable, t.factId, t.sourceId] })]
);

export const residences = pgTable('residences', {
	id: text('id').primaryKey(),
	personId: text('person_id')
		.notNull()
		.references(() => persons.id),
	placeId: text('place_id')
		.notNull()
		.references(() => places.id),
	from: jsonb('from').$type<FuzzyDate>(),
	to: jsonb('to').$type<FuzzyDate>(),
	status: text('status').$type<FactStatus>().notNull()
});

export const documents = pgTable('documents', {
	id: text('id').primaryKey(),
	title: text('title').notNull(),
	kind: text('kind').notNull(),
	date: jsonb('date').$type<FuzzyDate>(),
	storageKey: text('storage_key').notNull(),
	transcript: text('transcript').notNull().default(''),
	status: text('status').$type<FactStatus>().notNull(),
	uploadedBy: text('uploaded_by').notNull()
});

export const documentLinks = pgTable(
	'document_links',
	{
		documentId: text('document_id')
			.notNull()
			.references(() => documents.id),
		targetTable: text('target_table').notNull(),
		targetId: text('target_id').notNull()
	},
	(t) => [primaryKey({ columns: [t.documentId, t.targetTable, t.targetId] })]
);

export const changeLog = pgTable('change_log', {
	id: serial('id').primaryKey(),
	at: timestamp('at', { withTimezone: true }).notNull().defaultNow(),
	author: text('author').notNull(),
	/** form | chat | import */
	origin: text('origin').notNull(),
	tableName: text('table_name').notNull(),
	rowId: text('row_id').notNull(),
	before: jsonb('before'),
	after: jsonb('after'),
	undoneAt: timestamp('undone_at', { withTimezone: true }),
	/** Renseigné sur une ligne d'annulation : id du changement annulé. */
	undoOf: integer('undo_of')
});

export const users = pgTable('users', {
	id: text('id').primaryKey(),
	email: text('email').notNull().unique(),
	role: text('role').notNull()
});

/** Objets de famille privés (qui touchent des vivants, ou qu'on ne publie pas dans data.js) : l'objet entier au format d'un élément de `CANON_DATA.objets`, posé par l'import `famille.json`. */
export const objets = pgTable('objets', {
	id: text('id').primaryKey(),
	data: jsonb('data').notNull(),
	auteur: text('auteur').notNull(),
	maj: timestamp('maj', { withTimezone: true }).notNull().defaultNow()
});

/** Récits privés (parlent de vivants) : le récit entier au format d'un élément de `CANON_RECITS.recits`, posé par l'import `famille.json`. */
export const recits = pgTable('recits', {
	id: text('id').primaryKey(),
	data: jsonb('data').notNull(),
	auteur: text('auteur').notNull(),
	maj: timestamp('maj', { withTimezone: true }).notNull().defaultNow()
});
