import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { enTetesFichier, resolveDocumentPath } from './fichier';

const BS = String.fromCharCode(92);
const root = resolve('/data/documents');

describe('resolveDocumentPath', () => {
	it('accepte une clé dans le dossier, sous-dossier compris', () => {
		expect(resolveDocumentPath(root, 'd1.pdf')).toEqual({ file: resolve(root, 'd1.pdf') });
		expect(resolveDocumentPath(root, '2026/12/acte.jpg')).toEqual({ file: resolve(root, '2026/12/acte.jpg') });
	});
	it('une clé absolue reste dans le dossier', () => {
		expect(resolveDocumentPath(root, '/etc/passwd')).toEqual({ file: resolve(root, 'etc/passwd') });
	});
	it('refuse tout ce qui sort du dossier, et le dossier lui-même', () => {
		for (const k of ['', '.', '/', '../secret.txt', 'a/../../x', '..', 'a' + BS + 'b', '..' + BS + 'x', 'a.pdf' + String.fromCharCode(0)])
			expect(resolveDocumentPath(root, k), JSON.stringify(k)).toEqual({ status: 400 });
	});
});

describe('enTetesFichier', () => {
	it('PDF, image et son : en ligne, avec leur type', () => {
		expect(enTetesFichier('/d/acte.PDF', 10)).toMatchObject({ 'content-type': 'application/pdf', 'content-disposition': "inline; filename*=UTF-8''acte.PDF" });
		expect(enTetesFichier('/d/photo.jpeg', 10)['content-type']).toBe('image/jpeg');
		expect(enTetesFichier('/d/voix.m4a', 10)['content-type']).toBe('audio/mp4');
	});
	it('HTML, SVG ou inconnu : jamais interprété sur le site, téléchargé', () => {
		for (const f of ['/d/page.html', '/d/dessin.svg', '/d/sans-extension'])
			expect(enTetesFichier(f, 1), f).toMatchObject({ 'content-type': 'application/octet-stream', 'content-disposition': expect.stringMatching(/^attachment;/) });
	});
});
