/**
 * Page où renvoyer après la connexion : toujours un chemin de ce site, jamais une adresse
 * extérieure. On résout `raw` contre l'origine du site (comme le navigateur le ferait, tabulations
 * et antislash compris) et on ne garde le résultat que s'il reste sur la même origine.
 */
export function safeBack(raw: string | null, origin: string): string {
	if (!raw) return '/';
	try {
		const u = new URL(raw, origin);
		return u.origin === new URL(origin).origin ? u.pathname + u.search : '/';
	} catch {
		return '/';
	}
}
