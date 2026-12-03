/** Au plus `max` réponses en cours en tout, une seule par adresse et par conversation. */
export function creerControleur(max = 3) {
	let actifs = 0;
	const adresses = new Set<string>();
	const conversations = new Set<string>();
	return {
		get actifs() {
			return actifs;
		},
		acquerir(adresse: string, conversation?: string): { ok: true; liberer: () => void } | { ok: false; raison: 'occupe' | 'deja_en_cours' } {
			if (actifs >= max) return { ok: false, raison: 'occupe' };
			if (adresses.has(adresse) || (conversation && conversations.has(conversation))) return { ok: false, raison: 'deja_en_cours' };
			actifs++;
			adresses.add(adresse);
			if (conversation) conversations.add(conversation);
			let libre = false;
			return {
				ok: true,
				liberer: () => {
					if (libre) return;
					libre = true;
					actifs--;
					adresses.delete(adresse);
					if (conversation) conversations.delete(conversation);
				}
			};
		}
	};
}

export const controleurChat = creerControleur(3);
export const MESSAGE_OCCUPE = 'Le chat est très demandé, réessayez dans une minute.';
export const MESSAGE_DEJA_EN_COURS = 'Une réponse est déjà en cours, patientez un instant.';
