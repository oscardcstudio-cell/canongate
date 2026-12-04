import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import { configDefaults, defineConfig } from 'vitest/config';

export default defineConfig({
	// Chaque base PGlite rejoue les migrations : ~3 s sous charge.
	test: {
		testTimeout: 30_000,
		hookTimeout: 30_000,
		// tests/e2e : Playwright, lancé par « npx playwright test » ; scripts/ : node:test (npm run test:scripts)
		exclude: [...configDefaults.exclude, 'tests/e2e/**', 'scripts/**'],
		setupFiles: ['tests/setup-masquage.ts']
	},
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// adapter-node : le serveur tourne sur Railway.
			adapter: adapter()
		})
	]
});
