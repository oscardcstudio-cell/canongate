/** Au plus `max` réponses en cours en tout, une seule par appareil et par conversation, `maxParIp` par adresse. */
export function creerControleur(max = 6, maxParIp = 3) {
	let actifs = 0;
	const appareils = new Set<string>();
	const conversations = new Set<string>();
	const parIp = new Map<string, number>();
	return {
		get actifs() {
			return actifs;
		},
		acquerir(appareil: string, conversation?: string, ip?: string): { ok: true; liberer: () => void } | { ok: false; raison: 'occupe' | 'deja_en_cours' } {
			if (actifs >= max) return { ok: false, raison: 'occupe' };
			if (ip !== undefined && (parIp.get(ip) ?? 0) >= maxParIp) return { ok: false, raison: 'occupe' };
			if (appareils.has(appareil) || (conversation && conversations.has(conversation))) return { ok: false, raison: 'deja_en_cours' };
			actifs++;
			appareils.add(appareil);
			if (ip !== undefined) parIp.set(ip, (parIp.get(ip) ?? 0) + 1);
			if (conversation) conversations.add(conversation);
			let libre = false;
			return {
				ok: true,
				liberer: () => {
					if (libre) return;
					libre = true;
					actifs--;
					appareils.delete(appareil);
					if (ip !== undefined) {
						const n = (parIp.get(ip) ?? 1) - 1;
						if (n <= 0) parIp.delete(ip);
						else parIp.set(ip, n);
					}
					if (conversation) conversations.delete(conversation);
				}
			};
		}
	};
}

export const controleurChat = creerControleur(6, 3);
export const MESSAGE_OCCUPE = 'Le chat est très demandé, réessayez dans une minute.';
export const MESSAGE_DEJA_EN_COURS = 'Une réponse est déjà en cours, patientez un instant.';
