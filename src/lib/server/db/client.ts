import { drizzle } from 'drizzle-orm/node-postgres';
import type { PgDatabase, PgQueryResultHKT } from 'drizzle-orm/pg-core';
import * as schema from './schema';

/** Base de données typée, commune à PGlite (tests, dev) et node-postgres (prod). */
export type Db = PgDatabase<PgQueryResultHKT, typeof schema>;

let instance: Db | undefined;

/** Connexion paresseuse : rien ne se connecte à l'import. */
export function getDb(): Db {
	if (instance) return instance;
	const url = process.env.DATABASE_URL;
	if (!url) throw new Error('DATABASE_URL manquante');
	instance = drizzle(url, { schema }) as unknown as Db;
	return instance;
}
