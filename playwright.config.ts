import { defineConfig } from '@playwright/test';

// Port 4610 : jamais 4517 ni 4518 (serveurs de la maquette d'Oscar).
const PORT = 4610;

export default defineConfig({
	testDir: 'tests/e2e',
	use: {
		baseURL: `http://localhost:${PORT}`,
		// Le navigateur « headless shell » de Playwright n'est pas installé : on prend Chrome.
		channel: 'chrome'
	},
	webServer: {
		command: 'npm run build && node build',
		url: `http://localhost:${PORT}/health`,
		timeout: 180_000,
		reuseExistingServer: false,
		env: {
			PORT: String(PORT),
			// adapter-node suppose https sans ORIGIN : le contrôle anti-CSRF refuserait le formulaire.
			ORIGIN: `http://localhost:${PORT}`,
			CANON_ACCESS_CODE: 'test-code',
			CANON_SESSION_SECRET: 'test-secret',
			CANON_DEV_DB_DIR: 'data/private/e2e-db'
		}
	}
});
