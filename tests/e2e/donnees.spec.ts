import { expect, test } from '@playwright/test';

// Site ouvert (port 4611) : la maquette est servie par l'app, qui répond aussi à /api/donnees.
test.use({ baseURL: 'http://localhost:4611' });

test('/api/donnees : la base au format de la maquette, jamais en cache, vivants en prénom seul', async ({ request }) => {
	const r = await request.get('/api/donnees');
	expect(r.status()).toBe(200);
	expect(r.headers()['cache-control']).toBe('no-store');
	const d = await r.json();
	expect(d.persons).toHaveLength(18);
	expect(d.places).toHaveLength(10);
	expect(d.persons.find((p: { id: string }) => p.id === 'henri').prenom).toBe('Henri');
	expect(d.persons.find((p: { id: string }) => p.id === 'oscar').nom).toBe('');
	expect(d.blason.actuel).toContain('trois pals');
});

test('la maquette affiche ce que dit la réponse de l’API (réponse interceptée, Henri renommé)', async ({ page }) => {
	// Même réponse que le serveur, avec Henri renommé : ce que ferait une écriture en base (le chat, à l'étape suivante).
	await page.route('**/api/donnees', async (route) => {
		const reponse = await route.fetch();
		const d = await reponse.json();
		d.persons.find((p: { id: string }) => p.id === 'henri').prenom = 'Henri-Jean';
		await route.fulfill({ response: reponse, json: d });
	});
	await page.goto('/maquette/#/personne/henri');
	await expect(page.locator('#vue h1')).toContainText('Henri-Jean');
});

test('sans réponse du serveur, la maquette garde data.js', async ({ page }) => {
	await page.route('**/api/donnees', (route) => route.abort());
	await page.goto('/maquette/#/personne/henri');
	await expect(page.locator('#vue h1')).toContainText('Canecaude');
	await expect(page.locator('#vue h1')).toContainText('Henri');
	await expect(page.locator('#vue h1')).not.toContainText('Henri-Jean');
});

test('une réponse tardive (plus de 2 s) redessine la page ouverte', async ({ page }) => {
	await page.route('**/api/donnees', async (route) => {
		const reponse = await route.fetch();
		const d = await reponse.json();
		d.persons.find((p: { id: string }) => p.id === 'henri').prenom = 'Henri-Jean';
		await new Promise((r) => setTimeout(r, 5000));
		await route.fulfill({ response: reponse, json: d });
	});
	await page.goto('/maquette/#/personne/henri');
	await expect(page.locator('#vue h1')).toContainText('Canecaude');
	await expect(page.locator('#vue h1')).not.toContainText('Henri-Jean');
	await expect(page.locator('#vue h1')).toContainText('Henri-Jean', { timeout: 10000 });
});
