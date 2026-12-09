import { mkdirSync } from 'node:fs';
import { statfs } from 'node:fs/promises';
import { Server } from '@tus/server';
import { FileStore } from '@tus/file-store';
import { tusDir } from './store';

export const TUS_PATH = '/api/depot/fichiers';
const SEPT_JOURS = 7 * 24 * 3600 * 1000;
/** Ce qu'il doit rester de libre sur le volume après un envoi. */
export const PLACE_RESERVEE = 500 * 1024 * 1024;
export const MESSAGE_PLEIN = 'Le site n’a plus assez de place pour ce fichier. Dites-le à Oscar, ou envoyez un fichier plus petit.';

/** Espace libre du volume des dépôts (octets) ; objet pour pouvoir le simuler en test. */
export const volume = {
	libre: async (dir: string): Promise<number> => {
		const s = await statfs(dir);
		return Number(s.bavail) * Number(s.bsize);
	}
};

let courant: { dir: string; serveur: Server } | undefined;

/**
 * Serveur tus (envois reprenables) : aucune limite de taille, fichiers en cours dans
 * `<inbox>/.tus/`. Une coupure de réseau ne perd que le morceau en cours ; le client reprend
 * là où le serveur en est. Les envois abandonnés expirent au bout de 7 jours.
 */
export function serveurTus(): Server {
	const dir = tusDir();
	if (courant?.dir === dir) return courant.serveur;
	mkdirSync(dir, { recursive: true });
	const serveur = new Server({
		path: TUS_PATH,
		datastore: new FileStore({ directory: dir, expirationPeriodInMilliseconds: SEPT_JOURS }),
		// derrière le proxy de Railway l'adresse publique n'est pas celle que voit Node : chemin relatif
		relativeLocation: true,
		// Plafond : espace libre du volume moins 500 Mo. Au-delà, l'envoi est refusé avant d'écrire le moindre octet.
		onUploadCreate: async (_req, upload) => {
			// Sans taille annoncée (Upload-Defer-Length), le contrôle de place ne voit rien et l'envoi écrirait sans fin.
			if (upload.size === undefined) throw { status_code: 400, body: 'Upload-Length requis.' };
			const libre = await volume.libre(dir);
			if (libre - (upload.size ?? 0) < PLACE_RESERVEE) throw { status_code: 413, body: MESSAGE_PLEIN };
			return {};
		}
	});
	// Nettoyage des envois abandonnés : une fois au démarrage, puis chaque heure.
	const nettoyer = () => void serveur.cleanUpExpiredUploads().catch(() => {});
	nettoyer();
	setInterval(nettoyer, 3600_000).unref();
	courant = { dir, serveur };
	return serveur;
}

export const estRouteTus = (pathname: string) => pathname === TUS_PATH || pathname.startsWith(`${TUS_PATH}/`);
