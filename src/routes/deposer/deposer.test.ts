import { beforeAll, describe, expect, it, vi } from 'vitest';
import { createTestDb } from '../../lib/server/db/test-db';
import type { Db } from '../../lib/server/db/client';
import { documentLinks, documents, eventPersons, events, persons } from '../../lib/server/db/schema';

let db: Db;
vi.mock('../../lib/server/db/client', () => ({ getDb: async () => db }));

beforeAll(async () => {
	db = await createTestDb();
	await db.insert(persons).values([
		{ id: 'I9', given: 'Zoé', surname: 'Secretnom', living: true },
		{ id: 'I8', given: 'Louis', surname: 'Ancien', living: false },
		{ id: 'I7', given: 'Anne', surname: 'Ancienne', living: false }
	]);
	await db.insert(events).values([
		{ id: 'I9-birt', kind: 'naissance', title: 'Naissance de Zoé Secretnom', status: 'fait' },
		{ id: 'F1-marr', kind: 'mariage', title: 'Mariage de Louis Ancien et Zoé Secretnom', status: 'fait' },
		{ id: 'I8-deat', kind: 'deces', title: 'Décès de Louis Ancien', status: 'fait' }
	]);
	await db.insert(eventPersons).values([
		{ eventId: 'I9-birt', personId: 'I9', role: 'sujet' },
		{ eventId: 'F1-marr', personId: 'I8', role: 'epoux' },
		{ eventId: 'F1-marr', personId: 'I9', role: 'epouse' },
		{ eventId: 'I8-deat', personId: 'I8', role: 'sujet' }
	]);
	const photo = { kind: 'photo', storageKey: 'x.jpg', status: 'valide' as never, uploadedBy: 'essai' };
	await db.insert(documents).values([
		{ id: 'ph-louis', title: 'Louis au jardin', ...photo },
		{ id: 'ph-zoe', title: 'Zoé au jardin', ...photo }
	]);
	await db.insert(documentLinks).values([
		{ documentId: 'ph-louis', targetTable: 'persons', targetId: 'I8' },
		{ documentId: 'ph-zoe', targetTable: 'persons', targetId: 'I9' }
	]);
});

async function lien(id: string, session: { role: 'admin' } | null = null) {
	const { load } = await import('./+page.server');
	const r = (await load({ url: new URL(`http://localhost/deposer?lien=events:${id}`), locals: { session } } as never)) as { lien: { nom: string } | null };
	return r.lien?.nom;
}

describe('/deposer?lien=events:<id>', () => {
	it('le titre d’un événement d’un vivant (style GEDCOM) est générique', async () => {
		expect(await lien('I9-birt')).toBe('Une naissance');
		expect(await lien('F1-marr')).toBe('Un mariage');
	});
	it('un événement de défunts garde son titre ; un admin voit tout', async () => {
		expect(await lien('I8-deat')).toBe('Décès de Louis Ancien');
		expect(await lien('I9-birt', { role: 'admin' })).toBe('Naissance de Zoé Secretnom');
	});
});

describe('/deposer?retrait=<document>', () => {
	const retrait = async (id: string) => {
		const { load } = await import('./+page.server');
		return (await load({ url: new URL(`http://localhost/deposer?retrait=${id}`), locals: { session: null } } as never)) as { mode: string | null; lien: { table: string; id: string; nom: string; fiche: string } | null };
	};
	it('la demande porte la photo visée et ramène à sa page', async () => {
		expect(await retrait('ph-louis')).toMatchObject({ mode: 'retrait', lien: { table: 'documents', id: 'ph-louis', nom: 'Louis au jardin', fiche: '/maquette/#/document/ph-louis' } });
	});
	it('une photo inconnue ou masquée ne donne pas son titre', async () => {
		expect(await retrait('rien')).toMatchObject({ mode: null, lien: null });
		expect(await retrait('ph-zoe')).toMatchObject({ mode: null, lien: null });
	});
});
