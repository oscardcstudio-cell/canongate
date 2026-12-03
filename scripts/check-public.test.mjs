import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), 'check-public.mjs');

function depot(fichiers) {
	const dir = mkdtempSync(join(tmpdir(), 'check-public-'));
	const git = (...a) => execFileSync('git', a, { cwd: dir, stdio: 'ignore' });
	git('init', '-q');
	for (const [chemin, contenu] of Object.entries(fichiers)) {
		mkdirSync(dirname(join(dir, chemin)), { recursive: true });
		writeFileSync(join(dir, chemin), contenu);
	}
	git('add', '-f', '.');
	return dir;
}

function lancer(dir, noms) {
	const env = { ...process.env, CANON_PRIVATE_NAMES: noms };
	return spawnSync(process.execPath, [SCRIPT], { cwd: dir, env, encoding: 'utf8' });
}

test('dépôt propre : code 0', () => {
	const dir = depot({ 'a.txt': 'rien à voir', 'src/b.ts': 'export {}' });
	try {
		assert.equal(lancer(dir, 'Zorglub').status, 0);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('un nom de la liste dans un fichier : code 1 et le fichier est nommé', () => {
	const dir = depot({ 'notes/a.md': 'cousin ZORGLUB, né en 1950' });
	try {
		const r = lancer(dir, 'alice, zorglub');
		assert.equal(r.status, 1);
		assert.match(r.stderr, /notes\/a\.md/);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('fichier sous data/private/ ou uploads/ : code 1', () => {
	for (const chemin of ['data/private/x.json', 'uploads/photo.txt']) {
		const dir = depot({ [chemin]: 'x' });
		try {
			const r = lancer(dir, '');
			assert.equal(r.status, 1, chemin);
			assert.ok(r.stderr.includes(chemin));
		} finally {
			rmSync(dir, { recursive: true, force: true });
		}
	}
});

test('liste vide : seuls les chemins comptent', () => {
	const dir = depot({ 'a.md': 'Zorglub' });
	try {
		assert.equal(lancer(dir, '').status, 0);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});

test('fichiers binaires ignorés pour le contenu', () => {
	const dir = depot({ 'img.png': 'zorglub' });
	try {
		assert.equal(lancer(dir, 'zorglub').status, 0);
	} finally {
		rmSync(dir, { recursive: true, force: true });
	}
});
