import { beforeEach, describe, expect, it } from 'vitest';
import { eq } from 'drizzle-orm';
import { createTestDb } from '../db/test-db';
import type { Db } from '../db/client';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { importDemo } from '../import/demo';
import { persons } from '../db/schema';
import { creerOutilsArchive } from './outils';
import { creerLimiteur } from './limite';
import { traiterAnnulation, traiterChat } from './api';

let db: Db;
beforeEach(async () => {
	db = await createTestDb();
	await importDemo(db, canonData);
});
const faux = { CANON_CHAT_FAUX: '1', PATH: '/bin' } as NodeJS.ProcessEnv;

describe('POST /api/chat', () => {
	it('message de plus de 4000 caractères → 400', async () => {
		const r = await traiterChat({ corps: { message: 'a'.repeat(4001) }, ip: '1', db, deps: { env: faux } });
		expect(r.status).toBe(400);
		expect((await traiterChat({ corps: { message: '  ' }, ip: '1', db, deps: { env: faux } })).status).toBe(400);
	});
	it('sans identifiants → 503', async () => {
		const r = await traiterChat({ corps: { message: 'salut' }, ip: '1', db, deps: { env: { PATH: '/bin' } as NodeJS.ProcessEnv } });
		expect(r.status).toBe(503);
		expect((await r.json()).message).toBe("Le chat n'est pas encore branché.");
	});
	it('31e message de la même adresse → 429 en français', async () => {
		const limiteur = creerLimiteur();
		for (let i = 0; i < 30; i++) expect((await traiterChat({ corps: { message: 'salut' }, ip: '9.9.9.9', db, limiteur, deps: { env: faux } })).status).toBe(200);
		const r = await traiterChat({ corps: { message: 'salut' }, ip: '9.9.9.9', db, limiteur, deps: { env: faux } });
		expect(r.status).toBe(429);
		expect((await r.json()).message).toBe('Beaucoup de messages en peu de temps, réessayez dans un moment.');
	});
	it('flux SSE : événements texte puis fin', async () => {
		const r = await traiterChat({ corps: { message: 'salut' }, ip: '1', db, deps: { env: faux } });
		expect(r.headers.get('content-type')).toContain('text/event-stream');
		const t = await r.text();
		expect(t).toMatch(/event: texte\ndata: \{"type":"texte","delta":/);
		expect(t).toMatch(/event: fin\ndata: \{"type":"fin","conversation":"/);
	});
});

describe('POST /api/journal/annuler', () => {
	it('annule un groupe en ordre inverse, en une transaction', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', nom: 'Test', vivant: false, source: 'témoignage de Marie, 3 décembre 2026' });
		const logIds = o.modifications.map((m) => m.logId);
		expect(logIds.length).toBeGreaterThan(1);
		const r = await traiterAnnulation({ logIds, nom: 'Marie' }, db);
		expect(await r.json()).toEqual({ ok: true });
		expect(await db.select().from(persons).where(eq(persons.given, 'Zoé'))).toHaveLength(0);
	});
	it('premier échec : tout est remis comme avant, raison renvoyée', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', nom: 'Test', vivant: false, source: 'témoignage de Marie, 3 décembre 2026' });
		const logIds = o.modifications.map((m) => m.logId);
		expect(await (await traiterAnnulation({ logIds }, db)).json()).toEqual({ ok: true });
		// déjà annulé : l'échec est rapporté et rien ne bouge (aucune ligne de journal en plus)
		const avant = (await db.select().from(persons)).length;
		const r = await (await traiterAnnulation({ logIds, nom: 'Léa' }, db)).json();
		expect(r).toEqual({ ok: false, raison: 'already_undone' });
		expect((await db.select().from(persons)).length).toBe(avant);
	});
	it('un groupe où une annulation échoue en milieu n’en laisse aucune', async () => {
		const o = creerOutilsArchive(db, { auteur: 'Marie' });
		await o.gestionnaires.ajouter_personne({ prenom: 'Zoé', nom: 'Test', vivant: false, source: 'témoignage de Marie, 3 décembre 2026' });
		const logIds = o.modifications.map((m) => m.logId);
		const r = await (await traiterAnnulation({ logIds: [...logIds, 999999] , nom: 'x' }, db)).json();
		expect(r.ok).toBe(false);
		expect(await db.select().from(persons).where(eq(persons.given, 'Zoé'))).toHaveLength(1);
	});
	it('corps invalide → 400', async () => {
		expect((await traiterAnnulation({ logIds: [] }, db)).status).toBe(400);
		expect((await traiterAnnulation({ logIds: ['a'] }, db)).status).toBe(400);
	});
});
