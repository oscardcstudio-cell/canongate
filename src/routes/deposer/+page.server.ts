import { eq } from 'drizzle-orm';
import type { PageServerLoad } from './$types';
import { getDb } from '../../lib/server/db/client';
import { events, persons, places } from '../../lib/server/db/schema';

const TABLES = ['persons', 'places', 'events'] as const;
type Table = (typeof TABLES)[number];

/** `?lien=persons:andre` : ce à quoi le dépôt se rattache, avec son nom lisible. Inconnu : ignoré. */
export const load: PageServerLoad = async ({ url }) => {
	const brut = url.searchParams.get('lien') ?? '';
	const i = brut.indexOf(':');
	const table = brut.slice(0, i) as Table;
	const id = brut.slice(i + 1);
	if (i < 1 || !id || !TABLES.includes(table)) return { lien: null };

	const db = await getDb();
	let nom: string | undefined;
	if (table === 'persons') {
		const [p] = await db.select().from(persons).where(eq(persons.id, id));
		if (p && !p.living) nom = `${p.given} ${p.surname}`.trim();
		else if (p) nom = p.given;
	} else if (table === 'places') {
		nom = (await db.select().from(places).where(eq(places.id, id)))[0]?.name;
	} else {
		nom = (await db.select().from(events).where(eq(events.id, id)))[0]?.title;
	}
	return { lien: nom ? { table, id, nom } : null };
};
