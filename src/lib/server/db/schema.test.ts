import { describe, it, expect } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDb } from './test-db';
import { persons, places, events, eventPersons } from './schema';

describe('schéma de l’archive', () => {
	it('stocke une personne, un lieu et un événement à date floue', async () => {
		const db = await createTestDb();
		await db.insert(persons).values({
			id: 'andre',
			given: 'André',
			surname: 'de Canongettes de Canecaude',
			nameVariants: ['Andrieu'],
			sex: 'M',
			living: false,
			notes: ''
		});
		await db.insert(places).values({
			id: 'toulouse',
			name: 'Toulouse',
			historicNames: ['Tolosa'],
			lat: 43.6,
			lng: 1.44,
			kind: 'ville'
		});
		await db.insert(events).values({
			id: 'naissance-andre',
			kind: 'naissance',
			date: { kind: 'about', from: '1750' },
			placeId: 'toulouse',
			title: 'Naissance d’André',
			status: 'fait'
		});
		await db
			.insert(eventPersons)
			.values({ eventId: 'naissance-andre', personId: 'andre', role: 'sujet' });

		const [ev] = await db.select().from(events).where(eq(events.id, 'naissance-andre'));
		expect(ev.date?.kind).toBe('about');
		expect(ev.date?.from).toBe('1750');
		expect(ev.placeId).toBe('toulouse');

		const [p] = await db.select().from(persons).where(eq(persons.id, 'andre'));
		expect(p.nameVariants).toEqual(['Andrieu']);
		const links = await db.select().from(eventPersons);
		expect(links).toHaveLength(1);
		expect(links[0].personId).toBe('andre');
	});
});
