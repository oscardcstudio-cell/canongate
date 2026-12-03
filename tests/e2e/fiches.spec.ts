import { createHmac } from 'node:crypto';
import { expect, test, type BrowserContext } from '@playwright/test';

/** Cookie de session simulé : même format que le serveur (`<échéance>.<hmac hex>`). */
async function connecter(context: BrowserContext) {
	const expiry = String(Math.floor(Date.now() / 1000) + 3600);
	const sig = createHmac('sha256', 'test-secret').update(expiry).digest('hex');
	await context.addCookies([
		{ name: 'canon_session', value: encodeURIComponent(`${expiry}.${sig}`), url: 'http://localhost:4610' }
	]);
}

test.describe('sans session', () => {
	test('une fiche renvoie à la connexion', async ({ page }) => {
		await page.goto('/personnes/andre');
		await expect(page).toHaveURL(/\/connexion/);
		await expect(page.getByLabel('Code familial')).toBeVisible();
	});

	test('/health reste ouvert', async ({ request }) => {
		expect((await request.get('/health')).status()).toBe(200);
	});

	test('mauvais code : 401 et message', async ({ page }) => {
		await page.goto('/connexion');
		await page.getByLabel('Code familial').fill('faux');
		const [reponse] = await Promise.all([
			page.waitForResponse((r) => r.url().includes('/connexion') && r.request().method() === 'POST'),
			page.getByRole('button', { name: 'Entrer' }).click()
		]);
		expect(reponse.status()).toBe(401);
		await expect(page.getByRole('alert')).toHaveText('Ce n’est pas le bon code.');
	});

	test('bon code (espaces, majuscules) : on arrive sur la fiche demandée', async ({ page }) => {
		await page.goto('/personnes/andre');
		await page.getByLabel('Code familial').fill('  TEST-code ');
		await page.getByRole('button', { name: 'Entrer' }).click();
		await expect(page).toHaveURL(/\/personnes\/andre$/);
		await expect(page.getByRole('heading', { level: 1 })).toContainText('André');
	});
});

test.describe('avec session', () => {
	test.beforeEach(async ({ context }) => connecter(context));

	test('fiche d’André', async ({ page }) => {
		await page.goto('/personnes/andre');
		await expect(page.getByRole('heading', { level: 1 })).toContainText('André');
		await expect(page.getByTestId('naissance')).toContainText('1730');
		await expect(page.getByRole('link', { name: /Gabriel/ }).first()).toHaveAttribute('href', '/personnes/gabriel');
		await expect(page.getByText(/Chaix d.Est-Ange/).first()).toBeVisible();
		await expect(page.getByRole('heading', { name: /Ce qu.on ne sait pas/ })).toBeVisible();
		await expect(page.getByText('Portrait')).toBeVisible();
	});

	test('le décès d’André porte le badge « non vérifié »', async ({ page }) => {
		await page.goto('/personnes/andre');
		const deces = page.getByTestId('deces');
		await expect(deces).toContainText('1801');
		await expect(deces.getByText(/non vérifié/i)).toBeVisible();
	});

	test('fiche de Bongenoult : André et Henri avec leurs périodes', async ({ page }) => {
		await page.goto('/lieux/bongenoult');
		const habitants = page.locator('.cg-habitants');
		await expect(habitants.locator('li', { hasText: '1774 – 1801' })).toContainText('André');
		await expect(habitants.locator('li', { hasText: '1775 – 1854' })).toContainText('Henri');
	});

	test('360, 390, 768, 1024, 1440 px : aucun défilement horizontal, en-tête sur une ligne', async ({ page }) => {
		for (const largeur of [360, 390, 768, 1024, 1440]) {
			await page.setViewportSize({ width: largeur, height: 800 });
			for (const chemin of ['/personnes/andre', '/lieux/bongenoult', '/deposer']) {
				await page.goto(chemin);
				const ici = `${chemin} à ${largeur} px`;
				const [sw, cw] = await page.evaluate(() => [document.scrollingElement!.scrollWidth, document.scrollingElement!.clientWidth]);
				expect(sw, ici).toBeLessThanOrEqual(cw);
				// l'en-tête tient sur une ligne : aucun de ses éléments ne dépasse sa hauteur
				const tete = (await page.locator('.ui-tete').boundingBox())!;
				for (const el of await page.locator('.ui-tete a:visible, .ui-tete button:visible').all())
					expect((await el.boundingBox())!.height, ici).toBeLessThanOrEqual(tete.height);
				if (chemin === '/deposer') continue;
				const marque = (await page.locator('.ui-marque').boundingBox())!;
				const bouton = (await page.locator('.cg-deposer-btn').boundingBox())!;
				// la marque s'arrête au moins un espacement (12 px) avant le bouton
				expect(bouton.x - (marque.x + marque.width), ici).toBeGreaterThanOrEqual(12);
			}
		}
	});

	test('/archive renvoie à l’arbre de la maquette (302), « Retour » mène à la maquette', async ({ page }) => {
		// page.request porte le cookie de session ; le fixture request irait à la connexion (303)
		const r = await page.request.get('/archive', { maxRedirects: 0 });
		expect(r.status()).toBe(302);
		expect(r.headers()['location']).toBe('/maquette/#/arbre');
		for (const chemin of ['/personnes/andre', '/lieux/bongenoult', '/deposer']) {
			await page.goto(chemin);
			await expect(page.getByRole('link', { name: /Retour/ })).toHaveAttribute('href', '/maquette/');
		}
	});

	test('fiche inconnue : 404', async ({ page }) => {
		expect((await page.goto('/personnes/personne-n-existe-pas'))!.status()).toBe(404);
	});
});
