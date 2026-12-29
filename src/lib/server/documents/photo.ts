/**
 * Prépare une photo de famille avant de la ranger : seulement JPEG ou PNG, et sans ce que l'appareil y a écrit
 * (lieu de la prise de vue, date, modèle, miniature, légende du logiciel). On garde l'image, son profil de couleur
 * et le sens de lecture. `null` si ce n'est pas une image lisible.
 */
export function nettoyerPhoto(b: Buffer): { ext: 'jpg' | 'png'; octets: Buffer } | null {
	try {
		const jpg = b.length > 4 && b[0] === 0xff && b[1] === 0xd8 ? jpeg(b) : null;
		if (jpg) return { ext: 'jpg', octets: jpg };
		const p = b.subarray(0, 8).equals(SIGNATURE_PNG) ? png(b) : null;
		return p ? { ext: 'png', octets: p } : null;
	} catch {
		return null; // fichier tronqué : une lecture a dépassé la fin
	}
}

const SIGNATURE_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** Morceaux PNG gardés : l'image et ses couleurs ; ni texte, ni date, ni EXIF. */
const PNG_GARDES = new Set(['IHDR', 'PLTE', 'IDAT', 'IEND', 'tRNS', 'gAMA', 'cHRM', 'sRGB', 'iCCP', 'sBIT', 'bKGD', 'pHYs']);

function png(b: Buffer): Buffer | null {
	const out: Buffer[] = [SIGNATURE_PNG];
	let i = 8;
	while (i < b.length) {
		const fin = i + 12 + b.readUInt32BE(i);
		if (fin > b.length) return null;
		const type = b.toString('latin1', i + 4, i + 8);
		if (i === 8 && type !== 'IHDR') return null;
		if (PNG_GARDES.has(type)) out.push(b.subarray(i, fin));
		if (type === 'IEND') return Buffer.concat(out); // rien de ce qui suit l'image
		i = fin;
	}
	return null;
}

function jpeg(b: Buffer): Buffer | null {
	const out: Buffer[] = [];
	let sens = 1;
	let image = false;
	let i = 2;
	while (i < b.length) {
		if (b[i] !== 0xff) return null;
		const m = b[i + 1];
		if (m === 0xff) {
			i++; // octet de remplissage
			continue;
		}
		if (m === 0xd9) {
			if (!image) return null;
			out.push(b.subarray(i, i + 2));
			return Buffer.concat([Buffer.from([0xff, 0xd8]), ...(sens > 1 ? [exifSens(sens)] : []), ...out]); // les images annexes après la fin sont laissées
		}
		const fin = i + 2 + b.readUInt16BE(i + 2);
		if (fin > b.length) return null;
		const corps = b.subarray(i + 4, fin);
		if (m === 0xe1 && corps.toString('latin1', 0, 6) === 'Exif\0\0') sens = lireSens(corps.subarray(6));
		const app = m >= 0xe0 && m <= 0xef;
		const garde = !app ? m !== 0xfe : m === 0xe0 ? corps.toString('latin1', 0, 5) === 'JFIF\0' : m === 0xee || (m === 0xe2 && corps.toString('latin1', 0, 12) === 'ICC_PROFILE\0');
		if (garde) out.push(b.subarray(i, fin));
		i = fin;
		if (m !== 0xda) continue;
		image = true;
		// données de l'image : jusqu'au prochain marqueur qui n'est ni un octet échappé ni une reprise
		const debut = i;
		while (i < b.length - 1 && !(b[i] === 0xff && b[i + 1] !== 0 && b[i + 1] !== 0xff && !(b[i + 1] >= 0xd0 && b[i + 1] <= 0xd7))) i++;
		out.push(b.subarray(debut, i));
	}
	return null;
}

/** Sens de lecture (étiquette 0x0112 du premier répertoire EXIF), 1 à 8. */
function lireSens(t: Buffer): number {
	try {
		const le = t.toString('latin1', 0, 2) === 'II';
		const u16 = (o: number) => (le ? t.readUInt16LE(o) : t.readUInt16BE(o));
		const ifd = le ? t.readUInt32LE(4) : t.readUInt32BE(4);
		for (let k = 0; k < u16(ifd); k++) {
			const e = ifd + 2 + 12 * k;
			if (u16(e) !== 0x0112) continue;
			const v = u16(e + 8);
			return v >= 1 && v <= 8 ? v : 1;
		}
	} catch {
		/* EXIF abîmé : on garde l'image telle quelle */
	}
	return 1;
}

/** Bloc EXIF qui ne dit que le sens de lecture. */
function exifSens(sens: number): Buffer {
	const t = Buffer.from('ffe100224578696600004d4d002a00000008000101120003000000010000000000000000', 'hex');
	t.writeUInt16BE(sens, 28);
	return t;
}
