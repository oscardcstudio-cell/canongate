import { eq } from 'drizzle-orm';
import { titreEvenementVisible } from '../../lib/domain/visibility';
import type { PageServerLoad } from './$types';
import { getDb } from '../../lib/server/db/client';
import { eventPersons, events, persons, places } from '../../lib/server/db/schema';

const TABLES = ['persons', 'places', 'events'] as const;
type Table = (typeof TABLES)[number];

/** Longueur max d'un sujet libre affiché (`?sujet=La devise`) : au-delà, on coupe. */
const SUJET_MAX = 200;

/**
 * `?lien=persons:andre` : ce à quoi le dépôt se rattache, avec son nom lisible. Inconnu : ignoré.
 * `?sujet=…` : une question ouverte (« La devise »), affichée et reprise dans la note.
 * `?photo=1`, `?objet=1` : la page demande ce qu'il faut savoir d'une photo ou d'un objet.
 */
export const load: PageServerLoad = async ({ url, locals }) => {
	const sujet = (url.searchParams.get('sujet') ?? '').trim().slice(0, SUJET_MAX) || null;
	const mode = url.searchParams.has('photo') ? ('photo' as const) : url.searchParams.has('objet') ? ('objet' as const) : null;
	const brut = url.searchParams.get('lien') ?? '';
	const i = brut.indexOf(':');
	const table = brut.slice(0, i) as Table;
	const id = brut.slice(i + 1);
	if (i < 1 || !id || !TABLES.includes(table)) return { lien: null, sujet, mode };

	const db = await getDb();
	let nom: string | undefined;
	if (table === 'persons') {
		const [p] = await db.select().from(persons).where(eq(persons.id, id));
		if (p && !p.living) nom = `${p.given} ${p.surname}`.trim();
		else if (p) nom = p.given;
	} else if (table === 'places') {
		nom = (await db.select().from(places).where(eq(places.id, id)))[0]?.name;
	} else {
		const [e] = await db.select().from(events).where(eq(events.id, id));
		if (e) {
			const participants = await db
				.select({ living: persons.living })
				.from(eventPersons)
				.innerJoin(persons, eq(persons.id, eventPersons.personId))
				.where(eq(eventPersons.eventId, id));
			nom = titreEvenementVisible(e, participants, locals.session ?? null).title;
		}
	}
	return { lien: nom ? { table, id, nom } : null, sujet, mode };
};
