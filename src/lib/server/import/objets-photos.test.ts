import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { canonData } from '../../../../tests/fixtures/canon-data';
import { exportCanonData } from '../archive/canon-data';
import type { Db } from '../db/client';
import { documentLinks, documents, objets } from '../db/schema';
import { createTestDb } from '../db/test-db';
import { importDemo } from './demo';
import { FamilleError, importFamille, lireFamille, type FamilleInput } from './famille';

let db: Db;
vi.mock('../db/client', () => ({ getDb: async () => db }));

const jeu = (): FamilleInput => ({
	persons: [{ id: 'test-pere', remplace: 'pere', prenom: 'Prénomtest', nom: 'Fictif', vivant: true }],
	sources: { 'src-montre': { label: 'Entretien fictif', url: null } },
	objets: [
		{
			id: 'montre-test',
			nom: 'La montre',
			type: 'Montre',
			personnes: ['test-pere'],
			lieux: ['bongenoult'],
			sources: ['src-montre'],
			parcours: [{ quand: '1900', personne: 'andre', texte: 'Il l’achète.' }, { personne: 'test-pere', texte: 'Il la garde.', statut: 'temoignage' }]
		}
	],
	photos: [
		{ id: 'ph-montre', titre: 'La montre, de face', fichier: 'photos/IMG.JPEG', ajoutee_par: 'Testeur', personnes: ['test-pere'], objets: ['montre-test'] },
		{ id: 'ph-maison', titre: 'La maison', fichier: 'maison.png', annee: 1910, legende: 'Côté jardin', ajoutee_par: 'Testeur', lieux: ['bongenoult'] }
	]
});
type Doc = { id: string } & Record<string, unknown>;
type Export = { objets: { id: string; personnes: string[]; parcours: { personne?: string }[] }[]; documents: Doc[]; sources: Record<string, unknown> };
const sortie = async () => (await exportCanonData(db, null)) as unknown as Export;

beforeEach(async () => {
	delete process.env.CANON_MASQUER_VIVANTS; // le banc masque par défaut ; le site, non
	db = await createTestDb();
	await importDemo(db, canonData);
});

describe('objets et photos privés', () => {
	it('entrent en base, suivent `remplace`, sortent à côté des objets publics avec leur source ; rejouer ne change rien', async () => {
		const publics = (await sortie()).objets.map((o) => o.id);
		expect(publics).toEqual((canonData as unknown as Export).objets.map((o) => o.id));
		await importFamille(db, lireFamille(jeu()));
		const out = await sortie();
		expect(out.objets.map((o) => o.id)).toEqual([...publics, 'montre-test']);
		const montre = out.objets.at(-1)!;
		expect(montre.personnes).toEqual(['pere']);
		expect(montre.parcours.map((m) => m.personne)).toEqual(['andre', 'pere']);
		expect(out.sources['src-montre']).toBeTruthy();
		expect(out.documents[0]).toEqual({ id: 'ph-maison', titre: 'La maison', type: 'photo', annee: 1910, personnes: [], lieux: ['bongenoult'], objets: [], depose_par: 'Testeur', statut: 'valide', legende: 'Côté jardin', fichier: '/documents/ph-maison/fichier', mime: 'image/png' });
		expect(out.documents[1]).toMatchObject({ id: 'ph-montre', personnes: ['pere'], objets: ['montre-test'], mime: 'image/jpeg' });
		expect(await importFamille(db, lireFamille(jeu()))).toEqual({ ajoutes: 0, misAJour: 0, ignores: 0 });
	});

	it('un objet privé reprend la place de l’objet public du même id', async () => {
		const id = (canonData as unknown as Export).objets[0].id;
		await importFamille(db, { persons: [], objets: [{ id, nom: 'Mieux décrit', type: 'Cachet' }] });
		expect((await sortie()).objets.filter((o) => o.id === id)).toEqual([expect.objectContaining({ nom: 'Mieux décrit' })]);
	});

	it('masquage actif : ni objet privé, ni photo d’un vivant ou d’un objet privé ne sort', async () => {
		await importFamille(db, jeu());
		process.env.CANON_MASQUER_VIVANTS = '1';
		try {
			const out = await sortie();
			expect(out.objets.some((o) => o.id === 'montre-test')).toBe(false);
			expect(out.documents.some((d) => d.id === 'ph-montre')).toBe(false);
			expect(out.documents.some((d) => d.id === 'ph-maison')).toBe(true);
		} finally {
			delete process.env.CANON_MASQUER_VIVANTS;
		}
	});

	it('refuse personne, lieu, source ou objet inconnu, sans rien écrire', async () => {
		const o = { id: 'x', nom: 'X', type: 'X' };
		const p = { id: 'x', titre: 'X', fichier: 'x.jpg', ajoutee_par: 'T' };
		for (const mal of [
			{ objets: [{ ...o, personnes: ['inconnu'] }] },
			{ objets: [{ ...o, lieux: ['inconnu'] }] },
			{ objets: [{ ...o, sources: ['inconnue'] }] },
			{ objets: [{ ...o, parcours: [{ personne: 'inconnu', texte: 'a' }] }] },
			{ photos: [{ ...p, objets: ['inconnu'] }] },
			{ photos: [{ ...p, personnes: ['inconnu'] }] },
			{ photos: [{ ...p, lieux: ['inconnu'] }] }
		])
			await expect(importFamille(db, { persons: [], ...mal })).rejects.toBeInstanceOf(FamilleError);
		expect(await db.select().from(objets)).toEqual([]);
		expect(await db.select().from(documents)).toEqual([]);
	});

	it('lireFamille refuse une forme fausse', () => {
		const o = { id: 'x', nom: 'X', type: 'X' };
		const p = { id: 'x', titre: 'X', fichier: 'x.jpg', ajoutee_par: 'T' };
		for (const objets of ['x', [{ nom: 'X' }], [o, o], [{ ...o, nom: '' }], [{ ...o, statut: 'certain' }], [{ ...o, parcours: [{ texte: 'sans main' }] }], [{ ...o, dessin: '../x' }], [{ ...o, histoire: 3 }]])
			expect(() => lireFamille({ persons: [], objets })).toThrow(FamilleError);
		for (const photos of ['x', [p, p], [{ ...p, id: '../x' }], [{ ...p, fichier: 'x.svg' }], [{ ...p, ajoutee_par: '' }], [{ ...p, annee: '1900' }]])
			expect(() => lireFamille({ persons: [], photos })).toThrow(FamilleError);
	});
});

describe('/api/import/photo', () => {
	let dossier: string;
	const avant = process.env.CANON_DOCS_DIR;
	beforeAll(() => {
		dossier = mkdtempSync(join(tmpdir(), 'canon-photos-'));
		process.env.CANON_DOCS_DIR = dossier;
		process.env.CANON_ADMIN_TOKEN = 'jeton';
	});
	afterAll(() => {
		rmSync(dossier, { recursive: true, force: true });
		if (avant === undefined) delete process.env.CANON_DOCS_DIR;
		else process.env.CANON_DOCS_DIR = avant;
	});
	// le plus petit JPEG que la fonction accepte : une table, un début d'image, la fin
	const jpeg = Buffer.from('ffd8ffe1000b457869660000475053ffda0002112233ffd9', 'hex');
	const appel = async (method: 'PUT' | 'DELETE', id: string, corps?: Buffer, jeton = 'jeton') => {
		const route = await import('../../../routes/api/import/photo/[id]/+server');
		const request = new Request(`http://localhost/api/import/photo/x`, { method, headers: { authorization: `Bearer ${jeton}` }, body: corps ? new Uint8Array(corps) : undefined });
		return route[method]({ request, params: { id } } as never);
	};

	it('refuse sans le jeton, un id douteux ou autre chose qu’une image', async () => {
		expect((await appel('PUT', 'ph-montre', jpeg, 'faux')).status).toBe(401);
		expect((await appel('DELETE', 'ph-montre', undefined, 'faux')).status).toBe(401);
		expect((await appel('PUT', '../ailleurs', jpeg)).status).toBe(400);
		expect((await appel('PUT', 'ph-montre', Buffer.from('<svg/>'))).status).toBe(415);
		expect(existsSync(join(dossier, 'photos'))).toBe(false);
	});

	it('range la photo sans ses informations cachées ; le retrait enlève la fiche, les liens et le fichier', async () => {
		const r = await appel('PUT', 'ph-montre', jpeg);
		expect(await r.json()).toEqual({ ext: 'jpg' });
		const fichier = join(dossier, 'photos', 'ph-montre.jpg');
		expect(readFileSync(fichier).includes('GPS')).toBe(false);
		await importFamille(db, jeu());
		expect(await (await appel('DELETE', 'ph-montre')).json()).toEqual({ retiree: true });
		expect(existsSync(fichier)).toBe(false);
		expect((await db.select().from(documents)).map((d) => d.id)).toEqual(['ph-maison']);
		expect((await db.select().from(documentLinks)).map((l) => l.documentId)).toEqual(['ph-maison']);
		expect(await (await appel('DELETE', 'ph-montre')).json()).toEqual({ retiree: false });
	});
});
