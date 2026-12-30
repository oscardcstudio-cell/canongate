/**
 * Plafond global du chat, en mémoire, remis à zéro à minuit (heure de Paris) :
 * nombre de réponses par jour et coût cumulé (`total_cost_usd` du SDK). Lu à chaque appel, jamais figé.
 *   CANON_CHAT_OFF=1            coupe le chat
 *   CANON_CHAT_MAX_JOUR         réponses par jour (défaut 50, choix d'Oscar)
 *   CANON_CHAT_MAX_USD_JOUR     dollars par jour (défaut 2, choix d'Oscar)
 */
export const MESSAGE_PAUSE = 'Le chat est en pause.';
export const MESSAGE_PLAFOND = "Le chat a beaucoup servi aujourd'hui, il reprend demain.";

export type Refus = { status: 503; erreur: 'pause' | 'plafond'; message: string };

const jourParis = (t: number) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Europe/Paris', year: 'numeric', month: '2-digit', day: '2-digit' }).format(t);
const nombre = (v: string | undefined, defaut: number) => {
	const n = Number(v);
	return v !== undefined && v.trim() !== '' && Number.isFinite(n) && n >= 0 ? n : defaut;
};

export function creerPlafond(maintenant: () => number = Date.now) {
	let jour = jourParis(maintenant());
	let reponses = 0;
	let usd = 0;
	const roule = () => {
		const j = jourParis(maintenant());
		if (j !== jour) {
			jour = j;
			reponses = 0;
			usd = 0;
		}
	};
	return {
		/** `null` si le chat peut répondre, sinon la raison du refus. */
		verifier(env: NodeJS.ProcessEnv = process.env): Refus | null {
			if (env.CANON_CHAT_OFF === '1') return { status: 503, erreur: 'pause', message: MESSAGE_PAUSE };
			roule();
			if (reponses >= nombre(env.CANON_CHAT_MAX_JOUR, 50) || usd >= nombre(env.CANON_CHAT_MAX_USD_JOUR, 2)) return { status: 503, erreur: 'plafond', message: MESSAGE_PLAFOND };
			return null;
		},
		/** Dollars encore disponibles aujourd'hui, pour la recherche de famille qui partage ce plafond. */
		reste(env: NodeJS.ProcessEnv = process.env): number {
			roule();
			return Math.max(0, nombre(env.CANON_CHAT_MAX_USD_JOUR, 2) - usd);
		},
		/** Une réponse commence (une bascule sur la clé API en compte une de plus). */
		compter() {
			roule();
			reponses++;
		},
		ajouterCout(montant: number) {
			if (!Number.isFinite(montant) || montant <= 0) return;
			roule();
			usd += montant;
		},
		get etat() {
			roule();
			return { reponses, usd };
		}
	};
}

export const plafondChat = creerPlafond();
