import { defineConfig } from '@playwright/test';

// Ports 4610 (porte fermée), 4611 (site ouvert) et 4612 (chat, faux moteur) : jamais 4517 ni 4518 (serveurs de la maquette d'Oscar).
const PORT = 4610;
const PORT_OUVERT = 4611;
const PORT_CHAT = 4612;

const commun = {
	// adapter-node suppose https sans ORIGIN : le contrôle anti-CSRF refuserait le formulaire.
	CANON_SESSION_SECRET: 'test-secret',
	CANON_ADMIN_TOKEN: 'e2e-jeton-oscar',
	CANON_INBOX_DIR: 'data/private/e2e-inbox',
	// comme en ligne : adapter-node laisse passer les morceaux tus de 8 Mo
	BODY_SIZE_LIMIT: '16M',
	// aucun identifiant du chat hérité de la machine : sans faux moteur, le chat répond « pas encore branché »
	CLAUDE_CODE_OAUTH_TOKEN: '',
	ANTHROPIC_API_KEY: ''
};

export default defineConfig({
	testDir: 'tests/e2e',
	use: {
		baseURL: `http://localhost:${PORT}`,
		// Le navigateur « headless shell » de Playwright n'est pas installé : on prend Chrome.
		channel: 'chrome',
		// micro factice pour le bouton « Raconter à voix haute »
		launchOptions: { args: ['--use-fake-device-for-media-stream', '--use-fake-ui-for-media-stream'] },
		permissions: ['microphone']
	},
	webServer: [
		{
			// porte fermée : CANON_ACCESS_CODE défini
			command: 'npm run build && node build',
			url: `http://localhost:${PORT}/health`,
			timeout: 180_000,
			reuseExistingServer: false,
			env: {
				...commun,
				PORT: String(PORT),
				ORIGIN: `http://localhost:${PORT}`,
				CANON_ACCESS_CODE: 'test-code',
				CANON_DEV_DB_DIR: 'data/private/e2e-db'
			}
		},
		{
			// site ouvert (choix d'Oscar) : pas de code d'accès, même build, lancé quand le premier répond
			command: 'node tests/e2e/serveur-ouvert.mjs',
			url: `http://localhost:${PORT_OUVERT}/health`,
			timeout: 240_000,
			reuseExistingServer: false,
			env: {
				...commun,
				PORT: String(PORT_OUVERT),
				ORIGIN: `http://localhost:${PORT_OUVERT}`,
				CANON_INBOX_DIR: 'data/private/e2e-inbox-ouvert',
				CANON_DEV_DB_DIR: 'data/private/e2e-db-ouvert'
			}
		},
		{
			// le chat avec son faux moteur (CANON_CHAT_FAUX=1) : réponses scriptées, écritures réelles en base
			command: 'node tests/e2e/serveur-ouvert.mjs',
			url: `http://localhost:${PORT_CHAT}/health`,
			timeout: 240_000,
			reuseExistingServer: false,
			env: {
				...commun,
				PORT: String(PORT_CHAT),
				ORIGIN: `http://localhost:${PORT_CHAT}`,
				CANON_CHAT_FAUX: '1',
				CANON_INBOX_DIR: 'data/private/e2e-inbox-chat',
				CANON_DEV_DB_DIR: 'data/private/e2e-db-chat'
			}
		}
	]
});
