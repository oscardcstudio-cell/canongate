import { mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

/** Base de données typée, commune à PGlite (tests, dev) et node-postgres (prod). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let instance: Promise<Db> | undefined;

/**
 * Connexion paresseuse : rien ne se connecte à l'import.
 * Avec `DATABASE_URL` : Postgres (migrée, remplie avec la démo si vide). Sans : base PGlite locale (`data/private/dev-db`, ou
 * `CANON_DEV_DB_DIR`), migrée, et remplie avec le jeu de démo si elle est vide.
 */
export function getDb(): Promise<Db> {
	instance ??= open().catch((e) => {
		instance = undefined;
		throw e;
	});
	return instance;
}

async function open(): Promise<Db> {
	const url = process.env.DATABASE_URL;
	if (url) return openPostgres(url);
	// Jamais de PGlite silencieux en production (CANON_ALLOW_PGLITE=1 : essai local d'un build de prod).
	if (process.env.NODE_ENV === 'production' && process.env.CANON_ALLOW_PGLITE !== '1')
		throw new Error('DATABASE_URL manquant en production (CANON_ALLOW_PGLITE=1 pour un essai local avec PGlite).');
	return openLocal();
}

/** Production : migrations de `drizzle/` rejouées au démarrage (idempotent), démo importée si la base est vide. */
async function openPostgres(url: string): Promise<Db> {
	const [{ migrate }, { importDemo }, { loadCanonData }] = await Promise.all([
		import('drizzle-orm/node-postgres/migrator'),
		import('../import/demo'),
		import('../import/load-canon-data')
	]);
	const db = drizzle(url, { schema }) as unknown as Db;
	await migrate(db as never, {
		migrationsFolder: process.env.CANON_MIGRATIONS_DIR ?? join(process.cwd(), 'drizzle')
	});
	// En une transaction : un arrêt en plein import ne laisse pas une base à moitié remplie (qui ne serait plus « vide »).
	if ((await db.select({ id: schema.persons.id }).from(schema.persons).limit(1)).length === 0)
		await db.transaction(async (tx) => void (await importDemo(tx as unknown as Db, loadCanonData())));
	return db;
}

async function openLocal(): Promise<Db> {
	const [{ PGlite }, { drizzle: pglite }, { migrate }, { importDemo }, { loadCanonData }] =
		await Promise.all([
			import('@electric-sql/pglite'),
			import('drizzle-orm/pglite'),
			import('drizzle-orm/pglite/migrator'),
			import('../import/demo'),
			import('../import/load-canon-data')
		]);
	const dir = process.env.CANON_DEV_DB_DIR ?? join(process.cwd(), 'data', 'private', 'dev-db');
	mkdirSync(dirname(dir), { recursive: true }); // PGlite crée le dossier de la base, pas ses parents
	const db = pglite(new PGlite(dir), { schema }) as unknown as Db;
	await migrate(db as never, {
		migrationsFolder: process.env.CANON_MIGRATIONS_DIR ?? join(process.cwd(), 'drizzle')
	});
	// En une transaction : un arrêt en plein import ne laisse pas une base à moitié remplie (qui ne serait plus « vide »).
	if ((await db.select({ id: schema.persons.id }).from(schema.persons).limit(1)).length === 0)
		await db.transaction(async (tx) => void (await importDemo(tx as unknown as Db, loadCanonData())));
	return db;
}

