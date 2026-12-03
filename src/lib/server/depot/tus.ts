import { mkdirSync } from 'node:fs';
import { Server } from '@tus/server';
import { FileStore } from '@tus/file-store';
import { tusDir } from './store';

export const TUS_PATH = '/api/depot/fichiers';
const SEPT_JOURS = 7 * 24 * 3600 * 1000;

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
		relativeLocation: true
	});
	// Nettoyage des envois abandonnés : une fois au démarrage, puis chaque heure.
	const nettoyer = () => void serveur.cleanUpExpiredUploads().catch(() => {});
	nettoyer();
	setInterval(nettoyer, 3600_000).unref();
	courant = { dir, serveur };
	return serveur;
}

export const estRouteTus = (pathname: string) => pathname === TUS_PATH || pathname.startsWith(`${TUS_PATH}/`);
