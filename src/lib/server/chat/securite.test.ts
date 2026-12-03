import { describe, expect, it } from 'vitest';
import { mkdir, mkdtemp, rm, utimes, writeFile, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { cleIp, jetonGroupe, jetonValide, masquer, purger } from './securite';

describe('jeton de groupe', () => {
	it('HMAC-SHA256 hex des logIds joints par une virgule ; vérifié sans fuite de durée', () => {
		const j = jetonGroupe([1, 2, 3], 's');
		expect(j).toMatch(/^[0-9a-f]{64}$/);
		expect(jetonValide([1, 2, 3], j, 's')).toBe(true);
		expect(jetonValide([1, 2], j, 's')).toBe(false);
		expect(jetonValide([1, 2, 3], j, 'autre')).toBe(false);
		expect(jetonValide([1, 2, 3], 'zz', 's')).toBe(false);
		expect(jetonValide([1, 2, 3], undefined, 's')).toBe(false);
	});
});

describe('cleIp', () => {
	it('IPv4 telle quelle, IPv6 par /64, IPv4 mappée ramenée à l’IPv4', () => {
		expect(cleIp('203.0.113.7')).toBe('203.0.113.7');
		expect(cleIp('::ffff:203.0.113.7')).toBe('203.0.113.7');
		expect(cleIp('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).toBe(cleIp('2001:db8:1:2::1'));
		expect(cleIp('2001:db8:1:2:aaaa:bbbb:cccc:dddd')).not.toBe(cleIp('2001:db8:1:3:aaaa:bbbb:cccc:dddd'));
		expect(cleIp('::1')).toBe('0:0:0:0::/64');
	});
});

describe('masquer', () => {
	it('cache clés et jetons', () => {
		const t = masquer('401 avec sk-ant-oat01-abcdefghijklmnop et Bearer abcdefgh12345678 et ' + 'a'.repeat(40));
		expect(t).not.toMatch(/sk-ant|abcdefgh|aaaaaaaa/);
		expect(masquer('texte normal')).toBe('texte normal');
	});
});

describe('purger', () => {
	it('supprime ce qui a plus de 24 h, garde le récent', async () => {
		const d = await mkdtemp(join(tmpdir(), 'canon-purge-'));
		await mkdir(join(d, 'sous'));
		await writeFile(join(d, 'vieux.txt'), 'x');
		await writeFile(join(d, 'sous', 'vieux2.txt'), 'x');
		await writeFile(join(d, 'recent.txt'), 'x');
		const vieux = new Date(Date.now() - 48 * 3600_000);
		for (const f of ['vieux.txt', join('sous', 'vieux2.txt'), 'sous']) await utimes(join(d, f), vieux, vieux);
		await purger(d, 24 * 3600_000);
		expect((await readdir(d)).sort()).toEqual(['recent.txt']);
		await rm(d, { recursive: true, force: true });
	});
});
