import { createHmac } from 'node:crypto';
import { expect, test, type APIRequestContext, type BrowserContext } from '@playwright/test';

const BEARER = { authorization: 'Bearer e2e-jeton-oscar' };

async function connecter(context: BrowserContext) {
	const expiry = String(Math.floor(Date.now() / 1000) + 3600);
	const sig = createHmac('sha256', 'test-secret').update(expiry).digest('hex');
	await context.addCookies([
		{ name: 'canon_session', value: encodeURIComponent(`${expiry}.${sig}`), url: 'http://localhost:4610' }
	]);
}

// PNG 1x1
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

async function dernierDepot(request: APIRequestContext, nom: string) {
	const r = await request.get('/api/inbox', { headers: BEARER });
	expect(r.status()).toBe(200);
	const tous = (await r.json()) as any[];
	return tous.filter((d) => d.nom === nom).at(-1);
}

test.describe('boîte de réception : accès', () => {
	test('sans jeton : 401 ; avec jeton : 200 ; chemin vers depot.json : 400', async ({ request }) => {
		expect((await request.get('/api/inbox')).status()).toBe(401);
		expect((await request.get('/api/inbox', { headers: { authorization: 'Bearer faux' } })).status()).toBe(401);
		expect((await request.get('/api/inbox', { headers: BEARER })).status()).toBe(200);
		expect((await request.post('/api/depot', { data: {} })).status()).toBe(401);
		const id = '20261203-173000-abcdef';
		expect((await request.get(`/api/inbox/${id}/..%2Fdepot.json`, { headers: BEARER })).status()).toBe(400);
		for (const chemin of ['/api/%69nbox', '/api/inbox%2F', '/API/INBOX', '/api/%69nbox/' + id + '/traite'])
			expect((await request.get(chemin)).status(), chemin).toBe(401);
	});
});

test.describe('dépôt de la famille', () => {
	test.beforeEach(async ({ context }) => connecter(context));

	test('aucun débordement horizontal de 320 à 1440 px', async ({ page }) => {
		for (const largeur of [320, 360, 768, 1440]) {
			await page.setViewportSize({ width: largeur, height: 800 });
			await page.goto('/deposer?sujet=' + encodeURIComponent('Une très longue question ouverte sur la devise de la famille et son origine'));
			await page.locator('#fichiers').setInputFiles({ name: 'une-photo-au-nom-vraiment-tres-long-du-mariage-de-1952.png', mimeType: 'image/png', buffer: PNG });
			const voix = page.getByRole('button', { name: /Raconter/ });
			if (await voix.count()) await voix.click();
			const trop = await page.evaluate(() => {
				const w = document.documentElement.clientWidth;
				const fautifs = [...document.querySelectorAll('body *')]
					.filter((n) => !n.closest('.cg-rail ol') && n.getBoundingClientRect().right > w + 0.5)
					.slice(0, 5)
					.map((n) => `${n.tagName.toLowerCase()}.${n.className}`);
				return { defile: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - w, fautifs };
			});
			expect(trop, `largeur ${largeur}`).toEqual({ defile: 0, fautifs: [] });
		}
	});

	test('le bouton « Déposer » est dans l’en-tête des fiches personne et lieu', async ({ page }) => {
		for (const chemin of ['/personnes/andre', '/lieux/bongenoult']) {
			await page.goto(chemin);
			const bouton = page.getByRole('link', { name: 'Déposer' });
			await expect(bouton).toBeVisible();
			await expect(bouton).toHaveAttribute('href', '/deposer');
			const b = (await bouton.boundingBox())!;
			expect(b.y).toBeLessThan(60);
			expect(b.height).toBeGreaterThanOrEqual(44);
		}
	});

	test('une note et une image : « Merci, c’est bien arrivé », nom retenu, dépôt dans la boîte', async ({ page, request }) => {
		await page.goto('/deposer');
		await page.getByLabel('Votre nom').fill('Tante Marie E2E');
		await page.getByLabel('Ce que vous voulez nous dire').fill('Photo du mariage de 1952');
		await page.locator('#fichiers').setInputFiles({ name: 'mariage 1952.png', mimeType: 'image/png', buffer: PNG });
		await expect(page.getByText('Envoyé', { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Envoyer' }).click();
		await expect(page.getByText('Merci, c’est bien arrivé')).toBeVisible();

		const d = await dernierDepot(request, 'Tante Marie E2E');
		expect(d.note).toBe('Photo du mariage de 1952');
		expect(d.statut).toBe('nouveau');
		expect(d.fichiers[0]).toMatchObject({ nomFichier: 'mariage 1952.png', taille: PNG.length });
		const f = await request.get(`/api/inbox/${d.id}/${encodeURIComponent('mariage 1952.png')}`, { headers: BEARER });
		expect(f.status()).toBe(200);
		expect((await f.body()).equals(PNG)).toBe(true);

		await page.goto('/deposer');
		await expect(page.getByLabel('Votre nom')).toHaveValue('Tante Marie E2E');
	});

	test('un sujet libre (question ouverte de l’accueil) s’affiche et part dans la note', async ({ page, request }) => {
		await page.goto('/deposer?sujet=' + encodeURIComponent('La devise'));
		await expect(page.getByTestId('sujet')).toContainText('À propos de : La devise');
		await page.getByLabel('Votre nom').fill('Sujet E2E');
		await page.getByLabel('Ce que vous voulez nous dire').fill('Fidèle à soi.');
		await page.getByRole('button', { name: 'Envoyer' }).click();
		await expect(page.getByText('Merci, c’est bien arrivé')).toBeVisible();
		expect((await dernierDepot(request, 'Sujet E2E')).note).toBe('À propos de « La devise » :\nFidèle à soi.');
	});

	test('un envoi sans nom demande le nom en popup, puis part', async ({ page }) => {
		await page.goto('/deposer');
		await page.getByLabel('Ce que vous voulez nous dire').fill('bonjour');
		await page.getByRole('button', { name: 'Envoyer' }).click();
		const popup = page.getByRole('dialog');
		await popup.getByLabel('Qui êtes-vous ?').fill('Popup E2E');
		await popup.getByRole('button', { name: 'Envoyer' }).click();
		await expect(page.getByText('Merci, c’est bien arrivé')).toBeVisible();
	});

	test('un nom de fichier à points multiples est stocké et téléchargeable', async ({ page, request }) => {
		await page.goto('/deposer');
		await page.getByLabel('Votre nom').fill('Points E2E');
		await page.locator('#fichiers').setInputFiles({ name: 'Mariage 1952...pdf', mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4') });
		await expect(page.getByText('Envoyé', { exact: true })).toBeVisible();
		await page.getByRole('button', { name: 'Envoyer' }).click();
		await expect(page.getByText('Merci, c’est bien arrivé')).toBeVisible();
		const d = await dernierDepot(request, 'Points E2E');
		expect(d.fichiers[0].nomFichier).toBe('Mariage 1952.pdf');
		const f = await request.get(`/api/inbox/${d.id}/${encodeURIComponent(d.fichiers[0].nomFichier)}`, { headers: BEARER });
		expect(f.status()).toBe(200);
	});

	test('un fichier de 9 Mo (plus d’un morceau) arrive entier', async ({ page, request }) => {
		const gros = Buffer.alloc(9 * 1024 * 1024, 7);
		await page.goto('/deposer');
		await page.getByLabel('Votre nom').fill('Gros E2E');
		await page.locator('#fichiers').setInputFiles({ name: 'film.mp4', mimeType: 'video/mp4', buffer: gros });
		await expect(page.getByText('Envoyé', { exact: true })).toBeVisible({ timeout: 60_000 });
		await page.getByRole('button', { name: 'Envoyer' }).click();
		await expect(page.getByText('Merci, c’est bien arrivé')).toBeVisible();
		const d = await dernierDepot(request, 'Gros E2E');
		expect(d.fichiers[0].taille).toBe(gros.length);
	});

	test('depuis une fiche, « Je sais quelque chose » ouvre le dépôt rattaché', async ({ page, request }) => {
		await page.goto('/personnes/andre');
		await page.getByRole('link', { name: 'Je sais quelque chose' }).click();
		await expect(page).toHaveURL(/\/deposer\?lien=persons:andre$/);
		await expect(page.getByTestId('lien')).toContainText('À propos de : André');
		await page.getByLabel('Votre nom').fill('Lien E2E');
		await page.getByLabel('Ce que vous voulez nous dire').fill('Il avait une ferme.');
		await page.getByRole('button', { name: 'Envoyer' }).click();
		await expect(page.getByText('Merci, c’est bien arrivé')).toBeVisible();
		expect((await dernierDepot(request, 'Lien E2E')).lien).toEqual({ table: 'persons', id: 'andre' });
	});

	test('D4 : chaque fait daté porte « C’est faux ou incomplet ? » vers son événement', async ({ page, request }) => {
		await page.goto('/personnes/andre');
		const liens = page.getByRole('link', { name: 'C’est faux ou incomplet ?' });
		expect(await liens.count()).toBeGreaterThanOrEqual(2);
		const hrefs = await liens.evaluateAll((els) => els.map((e) => e.getAttribute('href')));
		for (const h of hrefs) expect(h).toMatch(/^\/deposer\?lien=(events|persons):/);
		expect(hrefs).toContain('/deposer?lien=events:naissance-andre');

		await page.getByTestId('naissance').getByRole('link', { name: 'C’est faux ou incomplet ?' }).click();
		await expect(page).toHaveURL(/lien=events:naissance-andre$/);
		await page.getByLabel('Votre nom').fill('Faux E2E');
		await page.getByLabel('Ce que vous voulez nous dire').fill('Plutôt 1731.');
		await page.getByRole('button', { name: 'Envoyer' }).click();
		await expect(page.getByText('Merci, c’est bien arrivé')).toBeVisible();
		expect((await dernierDepot(request, 'Faux E2E')).lien).toEqual({ table: 'events', id: 'naissance-andre' });
	});

	test('D1 : « Raconter à voix haute » enregistre, affiche la durée, et le son part avec le dépôt', async ({ page, request }) => {
		await page.goto('/deposer');
		await page.getByLabel('Votre nom').fill('Voix E2E');
		await page.getByRole('button', { name: 'Raconter à voix haute' }).click();
		await expect(page.getByTestId('duree')).toBeVisible();
		await expect(page.getByTestId('duree')).not.toHaveText('0:00', { timeout: 5000 });
		await page.getByRole('button', { name: /Arrêter/ }).click();
		await expect(page.getByText(/souvenir-raconte-.*\.webm/)).toBeVisible();
		await expect(page.getByText('Envoyé', { exact: true })).toBeVisible({ timeout: 30_000 });
		await page.getByRole('button', { name: 'Envoyer' }).click();
		await expect(page.getByText('Merci, c’est bien arrivé')).toBeVisible();
		const d = await dernierDepot(request, 'Voix E2E');
		expect(d.fichiers[0].type).toBe('audio/webm');
		expect(d.fichiers[0].taille).toBeGreaterThan(0);
	});
});
