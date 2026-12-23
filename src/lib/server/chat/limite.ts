/** Fenêtre glissante par adresse : au plus `max` messages par `fenetreMs`, en mémoire. */
export function creerLimiteur(opts: { max?: number; fenetreMs?: number; maintenant?: () => number } = {}) {
	const max = opts.max ?? 30;
	const fenetreMs = opts.fenetreMs ?? 60 * 60 * 1000;
	const maintenant = opts.maintenant ?? Date.now;
	const parAdresse = new Map<string, number[]>();

	const recentsDe = (adresse: string, t: number) => (parAdresse.get(adresse) ?? []).filter((x) => t - x < fenetreMs);

	return {
		/** Vrai si un message passerait maintenant, sans rien enregistrer. */
		peut(adresse: string): boolean {
			return recentsDe(adresse, maintenant()).length < max;
		},
		/** Enregistre un message ; faux si la limite est atteinte (le message n'est alors pas compté). */
		essayer(adresse: string): boolean {
			const t = maintenant();
			const recents = recentsDe(adresse, t);
			if (recents.length >= max) {
				parAdresse.set(adresse, recents);
				return false;
			}
			recents.push(t);
			parAdresse.set(adresse, recents);
			// Ménage : une adresse silencieuse ne reste pas en mémoire.
			if (parAdresse.size > 5000) for (const [a, l] of parAdresse) if (!l.some((x) => t - x < fenetreMs)) parAdresse.delete(a);
			return true;
		}
	};
}

/**
 * Plusieurs limiteurs à la fois (appareil et adresse) : le message n'est compté nulle part
 * si l'un d'eux refuse. Sinon un appareil qui insiste au-delà de sa limite userait, refus après refus,
 * le plafond de l'adresse qu'il partage avec les autres appareils de la maison.
 */
export function essayerTous(...paires: [ReturnType<typeof creerLimiteur>, string][]): boolean {
	if (!paires.every(([l, cle]) => l.peut(cle))) return false;
	for (const [l, cle] of paires) l.essayer(cle);
	return true;
}

/** Messages : 30 par heure et par appareil (cookie), puis un plafond plus large par adresse (100) pour les appareils qui changent. */
export const limiteChat = creerLimiteur();
export const limiteChatIp = creerLimiteur({ max: 100 });
/** Annulations : compteurs à part (60 par heure et par appareil, 200 par adresse), sans toucher aux messages du chat. */
export const limiteAnnulation = creerLimiteur({ max: 60 });
export const limiteAnnulationIp = creerLimiteur({ max: 200 });
export const MESSAGE_LIMITE = 'Beaucoup de messages en peu de temps, réessayez dans un moment.';
