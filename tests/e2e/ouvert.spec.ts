import { expect, test } from '@playwright/test';

// Site ouvert (choix d'Oscar) : serveur sans CANON_ACCESS_CODE, port 4611.
test.use({ baseURL: 'http://localhost:4611' });

test('sans cookie : fiche, dépôt et robots.txt sont ouverts, tout est noindex', async ({ page, request }) => {
	const r = await page.goto('/personnes/andre');
	expect(r!.status()).toBe(200);
	expect(r!.headers()['x-robots-tag']).toBe('noindex');
	await expect(page.getByRole('heading', { level: 1 })).toContainText('André');
	await page.goto('/deposer');
	await expect(page).toHaveURL(/\/deposer$/);
	await expect(page.getByLabel('Votre nom')).toBeVisible();
	const robots = await request.get('/robots.txt');
	expect(await robots.text()).toContain('Disallow: /');
});

test('sans cookie : un dépôt passe, la boîte reste fermée', async ({ page, request }) => {
	await page.goto('/deposer');
	await page.getByLabel('Votre nom').fill('Ouvert E2E');
	await page.getByLabel('Ce que vous voulez nous dire').fill('Bonjour');
	await page.getByRole('button', { name: 'Envoyer' }).click();
	await expect(page.getByText('Merci, c’est bien arrivé')).toBeVisible();
	expect((await request.get('/api/inbox')).status()).toBe(401);
});

test('l’accueil renvoie à la maquette (302)', async ({ request }) => {
	const r = await request.get('/', { maxRedirects: 0 });
	expect(r.status()).toBe(302);
	expect(r.headers()['location']).toBe('/maquette/');
});

test('au téléphone, défiler replie le haut et « Menu » le ramène', async ({ page }) => {
	await page.setViewportSize({ width: 390, height: 720 });
	await page.goto('http://localhost:4611/maquette/#/recits');
	await page.locator('#vue h1').waitFor();
	await page.mouse.wheel(0, 600);
	await expect(page.locator('.cg-tete')).toBeHidden();
	await page.getByRole('button', { name: /Réafficher le menu/ }).click();
	await expect(page.locator('.cg-tete')).toBeVisible();
});
