import { describe, expect, it } from 'vitest';
import { resolve } from 'node:path';
import { resolveMaquettePath } from './maquette';

const BS = String.fromCharCode(92);
const root = resolve('/srv/maquette');

describe('resolveMaquettePath', () => {
	it('accepte un fichier ou un sous-dossier', () => {
		expect(resolveMaquettePath(root, 'js/core.js')).toEqual({ file: resolve(root, 'js/core.js') });
		expect(resolveMaquettePath(root, '')).toEqual({ file: root });
	});
	it('refuse .. et antislash', () => {
		for (const p of ['../package.json', 'js/../../x', '..', 'a' + BS + 'b', '..' + BS + 'x', 'a/b' + String.fromCharCode(0)])
			expect(resolveMaquettePath(root, p), p).toEqual({ status: 400 });
	});
});
