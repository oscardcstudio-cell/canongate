import { eq } from 'drizzle-orm';
import { titreEvenementVisible } from '../../lib/domain/visibility';
import type { PageServerLoad } from './$types';
import { exportCanonData } from '../../lib/server/archive/canon-data';
import { getDb } from '../../lib/server/db/client';
import { eventPersons, events, persons, places } from '../../lib/server/db/schema';

const TABLES = ['persons', 'places', 'events', 'objets'] as const;
type Table = (typeof TABLES)[number];
/** La page du site où l'on revient après avoir déposé. */
const FICHES: Partial<Record<Table | 'documents', string>> = { persons: 'personne', places: 'lieu', objets: 'objet', documents: 'document' };
const fiche = (table: Table | 'documents', id: string) => (FICHES[table] ? `/maquette/#/${FICHES[table]}/${encodeURIComponent(id)}` : null);

/** Longueur max d'un sujet libre affiché (`?sujet=La devise`) : au-delà, on coupe. */
const SUJET_MAX = 200;

/**
 * `?lien=persons:andre` : ce à quoi le dépôt se rattache, avec son nom lisible. Inconnu : ignoré.
 * `?sujet=…` : une question ouverte (« La devise »), affichée et reprise dans la note.
 * `?photo=1`, `?objet=1` : la page demande ce qu'il faut savoir d'une photo ou d'un objet.
 * `?retrait=<document>` : demande de retrait d'une photo du site.
 */
export const load: PageServerLoad = async ({ url, locals }) => {
	const viewer = locals.session ?? null;
	const sujet = (url.searchParams.get('sujet') ?? '').trim().slice(0, SUJET_MAX) || null;
	/** Ce que ce visiteur voit sur le site : un titre ou un nom d'objet n'apparaît ici que s'il y est déjà. */
	const visible = async (cle: 'documents' | 'objets', id: string) =>
		((await exportCanonData(await getDb(), viewer))[cle] as { id: string; titre?: string; nom?: string }[]).find((x) => x.id === id);

	const retrait = url.searchParams.get('retrait');
	if (retrait) {
		const d = await visible('documents', retrait);
		if (d) return { lien: { table: 'documents' as const, id: d.id, nom: d.titre ?? 'Photo', fiche: fiche('documents', d.id) }, sujet: null, mode: 'retrait' as const };
	}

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
	} else if (table === 'objets') {
		nom = (await visible('objets', id))?.nom;
	} else {
		const [e] = await db.select().from(events).where(eq(events.id, id));
		if (e) {
			const participants = await db
				.select({ living: persons.living })
				.from(eventPersons)
				.innerJoin(persons, eq(persons.id, eventPersons.personId))
				.where(eq(eventPersons.eventId, id));
			nom = titreEvenementVisible(e, participants, viewer).title;
		}
	}
	return { lien: nom ? { table, id, nom, fiche: fiche(table, id) } : null, sujet, mode };
};
