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
 * Avec `DATABASE_URL` : Postgres (migrée, alignée sur la démo). Sans : base PGlite locale (`data/private/dev-db`, ou
 * `CANON_DEV_DB_DIR`), migrée, et alignée sur le jeu de démo.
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

/** Production : migrations de `drizzle/` rejouées au démarrage (idempotent), démo synchronisée (ajouts et mises à jour, jamais d'écrasement). */
async function openPostgres(url: string): Promise<Db> {
	const [{ migrate }, { syncDemo }, { loadCanonData }] = await Promise.all([
		import('drizzle-orm/node-postgres/migrator'),
		import('../import/demo'),
		import('../import/load-canon-data')
	]);
	const db = drizzle(url, { schema }) as unknown as Db;
	await migrate(db as never, {
		migrationsFolder: process.env.CANON_MIGRATIONS_DIR ?? join(process.cwd(), 'drizzle')
	});
	await syncDemoAtStart(db, syncDemo, loadCanonData);
	return db;
}

/** À chaque démarrage : aligne la base sur data.js (une transaction, rien d'écrasé de ce que des humains ont écrit). */
async function syncDemoAtStart(
	db: Db,
	syncDemo: typeof import('../import/demo').syncDemo,
	loadCanonData: typeof import('../import/load-canon-data').loadCanonData
) {
	const r = await syncDemo(db, loadCanonData());
	console.log(`démo : ${r.ajoutes} ajoutés, ${r.misAJour} mis à jour, ${r.supprimes} liens retirés`);
}

async function openLocal(): Promise<Db> {
	const [{ PGlite }, { drizzle: pglite }, { migrate }, { syncDemo }, { loadCanonData }] =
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
	await syncDemoAtStart(db, syncDemo, loadCanonData);
	return db;
}

