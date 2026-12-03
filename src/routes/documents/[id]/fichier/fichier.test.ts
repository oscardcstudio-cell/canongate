import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createTestDb } from '../../../../lib/server/db/test-db';
import type { Db } from '../../../../lib/server/db/client';
import { documents } from '../../../../lib/server/db/schema';

let db: Db;
vi.mock('../../../../lib/server/db/client', () => ({ getDb: async () => db }));

const base = await mkdtemp(join(tmpdir(), 'canon-docs-'));
const dossier = join(base, 'documents');
const avant = process.env.CANON_DOCS_DIR;

beforeAll(async () => {
	process.env.CANON_DOCS_DIR = dossier;
	await mkdir(join(dossier, 'actes'), { recursive: true });
	await writeFile(join(dossier, 'actes', 'mariage.pdf'), '%PDF-1.4 essai');
	await writeFile(join(dossier, 'brouillon.pdf'), '%PDF-1.4 pas encore validé');
	await writeFile(join(base, 'secret.txt'), 'hors du dossier');
	db = await createTestDb();
	const doc = (id: string, storageKey: string, status: string) =>
		({ id, title: id, kind: 'acte', storageKey, status, uploadedBy: 'Oscar' }) as never;
	await db.insert(documents).values([
		doc('ok', 'actes/mariage.pdf', 'valide'),
		doc('attente', 'brouillon.pdf', 'a_valider'),
		doc('evasion', '../secret.txt', 'valide'),
		doc('absent', 'actes/perdu.pdf', 'valide'),
		doc('dossier', 'actes', 'valide')
	]);
});

afterAll(async () => {
	if (avant === undefined) delete process.env.CANON_DOCS_DIR;
	else process.env.CANON_DOCS_DIR = avant;
	await rm(base, { recursive: true, force: true });
});

async function get(id: string) {
	const { GET } = await import('./+server');
	return GET({ params: { id } } as never);
}

describe('GET /documents/[id]/fichier', () => {
	it('sert le fichier d’un document validé, en ligne, avec son type', async () => {
		const r = await get('ok');
		expect(r.status).toBe(200);
		expect(r.headers.get('content-type')).toBe('application/pdf');
		expect(r.headers.get('content-disposition')).toBe("inline; filename*=UTF-8''mariage.pdf");
		expect(r.headers.get('x-content-type-options')).toBe('nosniff');
		expect(await r.text()).toBe('%PDF-1.4 essai');
	});
	it('404 : inconnu, pas validé, hors du dossier, fichier manquant, dossier', async () => {
		for (const id of ['inconnu', 'attente', 'evasion', 'absent', 'dossier'])
			await expect(get(id), id).rejects.toMatchObject({ status: 404 });
	});
});
