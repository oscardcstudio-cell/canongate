import { createHmac, timingSafeEqual } from 'node:crypto';
import { readdir, rm, stat } from 'node:fs/promises';
import { join } from 'node:path';

/** Jeton d'une action du chat : HMAC-SHA256 (hex) de « annuler: » + ses `logIds` joints par « , » (le préfixe sépare ces jetons des signatures de session). Seul le serveur peut le produire. */
export const jetonGroupe = (logIds: number[], secret: string) => createHmac('sha256', secret).update('annuler:' + logIds.join(',')).digest('hex');

export function jetonValide(logIds: number[], jeton: unknown, secret: string): boolean {
	if (typeof jeton !== 'string' || !/^[0-9a-f]{64}$/.test(jeton)) return false;
	return timingSafeEqual(Buffer.from(jeton, 'hex'), Buffer.from(jetonGroupe(logIds, secret), 'hex'));
}

/** Égalité de deux textes en temps constant. */
export const egalConstant = (a: string, b: string) =>
	timingSafeEqual(createHmac('sha256', 'cmp').update(a).digest(), createHmac('sha256', 'cmp').update(b).digest());

/** Clé de limitation d'une adresse : IPv4 telle quelle, IPv6 réduite à son préfixe /64, IPv4 « mappée » ramenée à l'IPv4. */
export function cleIp(ip: string): string {
	const a = ip.trim().toLowerCase().replace(/^\[|\]$/g, '').replace(/%.*$/, '');
	const mappee = /^(?:::ffff:|0:0:0:0:0:ffff:)(\d+\.\d+\.\d+\.\d+)$/.exec(a);
	if (mappee) return mappee[1]!;
	if (!a.includes(':')) return a;
	const [tete = '', queue] = a.split('::');
	const debut = tete ? tete.split(':') : [];
	const fin = queue === undefined ? [] : queue ? queue.split(':') : [];
	const milieu = queue === undefined ? [] : Array(Math.max(0, 8 - debut.length - fin.length)).fill('0');
	const groupes = [...debut, ...milieu, ...fin].slice(0, 8).map((g) => g.replace(/^0+(?=.)/, ''));
	return groupes.slice(0, 4).join(':') + '::/64';
}

/** Masque tout ce qui ressemble à un jeton ou à une clé avant d'écrire un journal. */
export function masquer(texte: string): string {
	return texte
		.replace(/sk-[A-Za-z0-9_-]{8,}/g, '***')
		.replace(/(Bearer\s+)[A-Za-z0-9._~+/=-]{8,}/gi, '$1***')
		.replace(/[A-Za-z0-9_-]{32,}/g, '***');
}

/** Journal serveur des échecs du chat (nature de l'erreur, jamais de secret). */
export function journaliser(nature: string, detail?: unknown) {
	const d = detail instanceof Error ? detail.message : detail === undefined ? '' : String(detail);
	console.error(`[chat] ${nature}${d ? ` : ${masquer(d).slice(0, 300)}` : ''}`);
}

/** Supprime ce qui est plus vieux que `ageMaxMs` sous `dossier` (le dossier lui-même reste). */
export async function purger(dossier: string, ageMaxMs: number, maintenant = Date.now()): Promise<void> {
	let noms: string[];
	try {
		noms = await readdir(dossier);
	} catch {
		return;
	}
	for (const n of noms) {
		const p = join(dossier, n);
		try {
			const s = await stat(p);
			if (s.isDirectory()) {
				await purger(p, ageMaxMs, maintenant);
				if (maintenant - s.mtimeMs > ageMaxMs && (await readdir(p)).length === 0) await rm(p, { recursive: true, force: true });
			} else if (maintenant - s.mtimeMs > ageMaxMs) await rm(p, { force: true });
		} catch {
			/* disparu entre-temps */
		}
	}
}

/** Au démarrage : le faux moteur ne doit jamais tourner en production. */
export function avertirChatFaux(env: NodeJS.ProcessEnv = process.env) {
	if (env.CANON_CHAT_FAUX === '1' && env.NODE_ENV === 'production')
		console.warn('[chat] ATTENTION : CANON_CHAT_FAUX=1 en production, le chat répond avec un faux moteur. À retirer.');
}
