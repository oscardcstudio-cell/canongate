import { beforeAll, describe, expect, it } from 'vitest';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from '../import/demo';
import { eventPersons, events, filiations, persons, places, residences } from '../db/schema';
import { presentPerson, titreEvenementVisible } from '../../domain/visibility';
import { listIndex, loadPerson, loadPlace } from './fiches';

let db: Db;
beforeAll(async () => {
	db = await createTestDb();
	await importDemo(db, canonData);
});

describe('fiches', () => {
	it('fiche d’André : naissance, décès non vérifié, famille, source, trous', async () => {
		const a = (await loadPerson(db, 'andre'))!;
		expect(a.birth?.date).toBe('22 août 1730');
		expect(a.death?.status).toBe('non_verifie');
		expect(a.family.find((f) => f.person.id === 'gabriel')?.relation).toBe('Parent');
		expect(a.family.find((f) => f.person.id === 'reine')?.relation).toBe('Conjointe');
		expect(a.sources.map((s) => s.id)).toContain('chaix');
		expect(a.gaps).toContain('Acte de décès à vérifier');
		expect(a.generation).toBe(6);
	});
	it('fiche de Bongenoult : André et Henri avec leurs périodes', async () => {
		const p = (await loadPlace(db, 'bongenoult'))!;
		const andre = p.residents.find((r) => r.person.id === 'andre')!;
		expect(andre.period).toBe('1774 – 1801');
		expect(p.residents.some((r) => r.person.id === 'henri')).toBe(true);
	});
	it('inconnus : null', async () => {
		expect(await loadPerson(db, 'nobody')).toBeNull();
		expect(await loadPlace(db, 'nowhere')).toBeNull();
	});
	it('accueil : personnes par génération, lieux', async () => {
		const i = await listIndex(db);
		expect(i.persons[0].id).toBe('louis');
		expect(i.places.length).toBe(canonData.places.length);
	});
});

describe('vivants sur le site ouvert : prénom seul', () => {
	let vdb: Db;
	beforeAll(async () => {
		vdb = await createTestDb();
		await vdb.insert(places).values({ id: 'maison', name: 'Rue des Tilleuls', kind: 'maison' });
		await vdb.insert(persons).values([
			{ id: 'pere', given: 'Henri', surname: 'Ancien', living: false },
			{ id: 'zoe', given: 'Zoé', surname: 'Secretnom', living: true, notes: 'Habite chez sa tante' }
		]);
		await vdb.insert(filiations).values({ parentId: 'pere', childId: 'zoe', kind: 'biologique', status: 'fait' });
		await vdb.insert(residences).values({
			id: 'r1',
			personId: 'zoe',
			placeId: 'maison',
			from: { kind: 'exact', from: '2010' },
			to: null,
			status: 'fait'
		});
		await vdb.insert(events).values({
			id: 'e1',
			kind: 'evenement',
			title: 'Fête des Secretnom',
			placeId: 'maison',
			status: 'fait'
		});
		await vdb.insert(eventPersons).values({ eventId: 'e1', personId: 'zoe', role: 'sujet' });
	});

	it('/personnes/<id> : prénom, ni nom, ni dates, ni résidences, ni lieux', async () => {
		const f = (await loadPerson(vdb, 'zoe', null))!;
		expect(f.name).toBe('Zoé');
		expect(f.surname).toBe('');
		expect(f.chrono).toEqual([]);
		expect(f.places).toEqual([]);
		expect(f.notes).toBe('');
		const brut = JSON.stringify(f);
		for (const interdit of ['Secretnom', 'Tilleuls', '2010', 'tante']) expect(brut).not.toContain(interdit);
	});

	it('la fiche d’un parent montre l’enfant vivant par son prénom', async () => {
		const p = (await loadPerson(vdb, 'pere', null))!;
		const e = p.family.find((x) => x.person.id === 'zoe')!;
		expect(e.person.name).toBe('Zoé');
		expect(e.person.years).toBe('vivant');
		expect(JSON.stringify(p)).not.toContain('Secretnom');
	});

	it('la fiche d’un lieu cache résidents et événements des vivants', async () => {
		const l = (await loadPlace(vdb, 'maison', null))!;
		expect(l.residents).toEqual([]);
		expect(l.events).toEqual([]);
		expect(JSON.stringify(l)).not.toContain('Secretnom');
	});

	it('l’index n’affiche que le prénom', async () => {
		const i = await listIndex(vdb, null);
		expect(i.persons.find((p) => p.id === 'zoe')!.name).toBe('Zoé');
	});

	it('titreEvenementVisible : libellé générique selon le genre dès qu’un participant vivant est masqué', () => {
		const vivant = [{ living: true }, { living: false }];
		const lib = (kind: string) => titreEvenementVisible({ kind, title: 'Naissance de Zoé Secretnom' }, vivant, null);
		expect(lib('naissance')).toEqual({ title: 'Une naissance', masque: true });
		expect(lib('deces').title).toBe('Un décès');
		expect(lib('mariage').title).toBe('Un mariage');
		expect(lib('evenement').title).toBe('Un événement');
		expect(titreEvenementVisible({ kind: 'mariage', title: 'Mariage de A et B' }, vivant, { role: 'editeur' })).toEqual({ title: 'Mariage de A et B', masque: false });
		expect(titreEvenementVisible({ kind: 'mariage', title: 'Mariage de A et B' }, [{ living: false }], null).masque).toBe(false);
	});

	it('la fiche d’un défunt ne nomme pas un vivant dans un événement partagé, ni date ni lieu', async () => {
		await vdb.insert(events).values({
			id: 'e2',
			kind: 'evenement',
			title: 'Voyage avec Zoé Secretnom',
			date: { kind: 'exact', from: '2015' },
			placeId: 'maison',
			status: 'fait'
		});
		await vdb.insert(eventPersons).values([
			{ eventId: 'e2', personId: 'pere', role: 'sujet' },
			{ eventId: 'e2', personId: 'zoe', role: 'participant' }
		]);
		const p = (await loadPerson(vdb, 'pere', null))!;
		const item = p.chrono.find((c) => c.key === 'e2')!;
		expect(item).toMatchObject({ label: 'Un événement', date: '', place: null });
		expect(JSON.stringify(p)).not.toContain('Secretnom');
		expect((await loadPerson(vdb, 'pere', { role: 'admin' }))!.chrono.find((c) => c.key === 'e2')!.label).toBe('Voyage avec Zoé Secretnom');
	});

	it('un éditeur ou un admin voit tout', async () => {
		const f = (await loadPerson(vdb, 'zoe', { role: 'editeur' }))!;
		expect(f.name).toBe('Zoé Secretnom');
		expect(f.chrono.length).toBe(3);
		expect((await loadPlace(vdb, 'maison', { role: 'admin' }))!.residents.length).toBe(1);
		expect(presentPerson({ given: 'Zoé', surname: 'S', living: true }, { role: 'lecteur' }).name).toBe('Zoé');
	});
});
