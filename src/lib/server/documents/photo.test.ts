import { describe, expect, it } from 'vitest';
import { deflateSync } from 'node:zlib';
import { nettoyerPhoto } from './photo';

const seg = (m: number, corps: Buffer) => {
	const t = Buffer.from([0xff, m, 0, 0]);
	t.writeUInt16BE(corps.length + 2, 2);
	return Buffer.concat([t, corps]);
};
const exif = (sens: number, le = false) => {
	const t = Buffer.alloc(26);
	t.write(le ? 'II' : 'MM', 'latin1');
	const u16 = (v: number, o: number) => (le ? t.writeUInt16LE(v, o) : t.writeUInt16BE(v, o));
	const u32 = (v: number, o: number) => (le ? t.writeUInt32LE(v, o) : t.writeUInt32BE(v, o));
	u16(42, 2);
	u32(8, 4);
	u16(1, 8);
	u16(0x0112, 10);
	u16(3, 12);
	u32(1, 14);
	u16(sens, 18);
	return Buffer.concat([Buffer.from('Exif\0\0', 'latin1'), t, Buffer.from('GPS 43.36 N')]);
};
const image = Buffer.concat([seg(0xdb, Buffer.alloc(65)), seg(0xda, Buffer.from([1, 1, 0, 0, 63, 0])), Buffer.from([0x12, 0xff, 0x00, 0x34, 0xff, 0xd0, 0x56])]);
const jpeg = (...avant: Buffer[]) => Buffer.concat([Buffer.from([0xff, 0xd8]), ...avant, image, Buffer.from([0xff, 0xd9])]);

describe('nettoyerPhoto', () => {
	it('JPEG : retire EXIF, IPTC, XMP et commentaires, garde JFIF, profil de couleur et image', () => {
		const jfif = seg(0xe0, Buffer.from('JFIF\0\x01\x01', 'latin1'));
		const icc = seg(0xe2, Buffer.from('ICC_PROFILE\0abc', 'latin1'));
		const r = nettoyerPhoto(jpeg(jfif, seg(0xe1, exif(1)), icc, seg(0xe2, Buffer.from('MPF\0GPS')), seg(0xed, Buffer.from('Photoshop GPS')), seg(0xfe, Buffer.from('GPS'))))!;
		expect(r.ext).toBe('jpg');
		expect(r.octets.equals(jpeg(jfif, icc))).toBe(true);
	});

	it.each([false, true])('JPEG : garde le sens de lecture, sans le reste de l’EXIF (petit-boutiste : %s)', (le) => {
		const r = nettoyerPhoto(jpeg(seg(0xe1, exif(6, le))))!;
		expect(r.octets.includes('GPS')).toBe(false);
		// relu par la même fonction : le sens est toujours là, et le résultat ne bouge plus
		expect(r.octets.length).toBe(jpeg().length + 36);
		expect(r.octets[2 + 29]).toBe(6);
		expect(nettoyerPhoto(r.octets)!.octets.equals(r.octets)).toBe(true);
	});

	it('JPEG : laisse ce qui suit la fin de l’image', () => {
		const r = nettoyerPhoto(Buffer.concat([jpeg(), jpeg(seg(0xe1, exif(1)))]))!;
		expect(r.octets.equals(jpeg())).toBe(true);
	});

	it('PNG : retire textes, date et EXIF', () => {
		const c = (type: string, d: Buffer) => {
			const n = Buffer.alloc(4);
			n.writeUInt32BE(d.length);
			return Buffer.concat([n, Buffer.from(type, 'latin1'), d, Buffer.alloc(4)]);
		};
		const sig = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
		const garde = [c('IHDR', Buffer.alloc(13)), c('IDAT', deflateSync(Buffer.alloc(4))), c('IEND', Buffer.alloc(0))];
		const r = nettoyerPhoto(Buffer.concat([sig, garde[0], c('eXIf', Buffer.from('GPS')), c('iTXt', Buffer.from('GPS')), c('tIME', Buffer.alloc(7)), garde[1], garde[2], Buffer.from('suite')]))!;
		expect(r).toEqual({ ext: 'png', octets: Buffer.concat([sig, ...garde]) });
	});

	it('refuse le reste : HTML, SVG, fichier tronqué ou vide', () => {
		for (const b of [Buffer.from('<svg onload=alert(1)>'), Buffer.alloc(0), jpeg().subarray(0, 40), Buffer.from([0xff, 0xd8, 0xff, 0xd9, 0]), Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0])])
			expect(nettoyerPhoto(b)).toBeNull();
	});
});
