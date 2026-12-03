/** Fenêtre glissante par adresse : au plus `max` messages par `fenetreMs`, en mémoire. */
export function creerLimiteur(opts: { max?: number; fenetreMs?: number; maintenant?: () => number } = {}) {
	const max = opts.max ?? 30;
	const fenetreMs = opts.fenetreMs ?? 60 * 60 * 1000;
	const maintenant = opts.maintenant ?? Date.now;
	const parAdresse = new Map<string, number[]>();

	return {
		/** Enregistre un message ; faux si la limite est atteinte (le message n'est alors pas compté). */
		essayer(adresse: string): boolean {
			const t = maintenant();
			const recents = (parAdresse.get(adresse) ?? []).filter((x) => t - x < fenetreMs);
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

/** Messages : 30 par heure et par appareil (cookie), puis un plafond plus large par adresse (100) pour les appareils qui changent. */
export const limiteChat = creerLimiteur();
export const limiteChatIp = creerLimiteur({ max: 100 });
/** Annulations : compteurs à part (60 par heure et par appareil, 200 par adresse), sans toucher aux messages du chat. */
export const limiteAnnulation = creerLimiteur({ max: 60 });
export const limiteAnnulationIp = creerLimiteur({ max: 200 });
export const MESSAGE_LIMITE = 'Beaucoup de messages en peu de temps, réessayez dans un moment.';
