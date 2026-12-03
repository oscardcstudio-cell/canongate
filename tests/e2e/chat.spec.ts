import { expect, test, type Page } from '@playwright/test';

// Le chat sur la maquette. Serveur 4612 : faux moteur (CANON_CHAT_FAUX=1), écritures réelles en base.
// Serveur 4611 : ni identifiants ni faux moteur, le chat n'est « pas encore branché ».
const CHAT = 'http://localhost:4612';
const SANS = 'http://localhost:4611';
const BEARER = { authorization: 'Bearer e2e-jeton-oscar' };

// PNG 1x1
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64');

// Une seule réponse à la fois par adresse : les essais du chat passent l'un après l'autre.
test.describe.configure({ mode: 'serial' });

async function ouvrir(page: Page, base = CHAT) {
	await page.goto(`${base}/maquette/#/`);
	await page.getByRole('button', { name: 'Demander' }).click();
	const panneau = page.getByRole('dialog', { name: 'Demander' });
	await expect(panneau).toBeVisible();
	return panneau;
}

async function envoyer(page: Page, texte: string) {
	await page.locator('#chat-texte').fill(texte);
	await page.locator('#chat-envoyer').click();
}

const nbPersonnes = (page: Page, prenom: string, nom: string) =>
	page.evaluate(
		([p, n]) => (window as any).CG.D.persons.filter((x: any) => x.prenom === p && x.nom === n).length,
		[prenom, nom]
	);

test('« Demander » ouvre le panneau, Échap le ferme, le focus reste dedans', async ({ page }) => {
	await page.goto(`${CHAT}/maquette/#/`);
	const bouton = page.getByRole('button', { name: 'Demander' });
	const b = (await bouton.boundingBox())!;
	expect(b.y).toBeLessThan(60);
	expect(b.height).toBeGreaterThanOrEqual(44);
	await bouton.click();
	const panneau = page.getByRole('dialog', { name: 'Demander' });
	await expect(panneau).toBeVisible();
	expect(await page.evaluate(() => document.getElementById('chat')!.innerText + document.querySelector('.cg-tete')!.textContent)).not.toMatch(/archive/i);
	for (let i = 0; i < 12; i++) {
		await page.keyboard.press('Tab');
		expect(await page.evaluate(() => !!document.activeElement?.closest('#chat'))).toBe(true);
	}
	await page.keyboard.press('Escape');
	await expect(panneau).toBeHidden();
	await expect(bouton).toBeFocused();
});

test('un message : la réponse arrive en flux, le nom est retenu', async ({ page }) => {
	await ouvrir(page);
	await page.getByLabel('Votre nom').fill('Paul E2E');
	const reponse = page.waitForResponse((r) => r.url().endsWith('/api/chat'));
	await envoyer(page, 'Bonjour');
	expect((await reponse).headers()['content-type']).toContain('text/event-stream');
	await expect(page.locator('.cg-msg--site').last()).toContainText('je suis là pour aider');
	await expect(page.locator('#chat-envoyer')).toBeEnabled();
	expect(await page.evaluate(() => localStorage.getItem('canon_nom'))).toBe('Paul E2E');
	await page.reload();
	await page.getByRole('button', { name: 'Demander' }).click();
	await expect(page.getByLabel('Votre nom')).toHaveValue('Paul E2E');
});

test('« ajoute Marie Test » : carte, la page la montre ; Annuler : la donnée revient', async ({ page, request }) => {
	await ouvrir(page);
	await page.getByLabel('Votre nom').fill('Paul E2E');
	const avant = await nbPersonnes(page, 'Marie', 'Test');
	await envoyer(page, 'ajoute Marie Test');
	const carte = page.locator('.cg-modif').last();
	await expect(carte).toContainText('Marie Test');
	await expect(carte).toHaveAttribute('data-etat', 'ok');
	await expect.poll(() => nbPersonnes(page, 'Marie', 'Test')).toBe(avant + 1);
	await expect(page.locator('#chat-journal')).toBeVisible();

	await carte.getByRole('button', { name: 'Annuler' }).click();
	await expect(carte).toHaveAttribute('data-etat', 'inactif');
	await expect(carte).toContainText('revenue comme avant');
	await expect.poll(() => nbPersonnes(page, 'Marie', 'Test')).toBe(avant);
	const d = await (await request.get(`${CHAT}/api/donnees`)).json();
	expect(d.persons.filter((p: any) => p.prenom === 'Marie' && p.nom === 'Test')).toHaveLength(avant);
	await expect(page.locator('#journal-titre')).toContainText('1 annulé');
});

test('une pièce jointe : dépôt créé, son id et sa clé partent avec le message', async ({ page, request }) => {
	await ouvrir(page);
	await page.getByLabel('Votre nom').fill('Joint E2E');
	await page.locator('#chat-fichiers').setInputFiles({ name: 'mariage 1952.png', mimeType: 'image/png', buffer: PNG });
	await expect(page.locator('.cg-msg--note')).toContainText('Bien reçu : mariage 1952.png');
	await expect(page.locator('.cg-joint')).toContainText('Prêt');

	const demande = page.waitForRequest((r) => r.url().endsWith('/api/chat') && r.method() === 'POST');
	await envoyer(page, 'C’est le mariage de mes grands-parents');
	const corps = (await demande).postDataJSON();
	expect(corps.depotId).toMatch(/\S/);
	expect(corps.depotCle).toMatch(/^[A-Za-z0-9-]{8,64}$/);
	await expect(page.locator('.cg-msg--moi').last()).toContainText('mariage 1952.png');
	await expect(page.locator('.cg-joint')).toHaveCount(0);

	const tous = (await (await request.get(`${CHAT}/api/inbox`, { headers: BEARER })).json()) as any[];
	const depot = tous.find((x) => x.id === corps.depotId);
	expect(depot).toBeTruthy();
	expect(depot.nom).toBe('Joint E2E');
	expect(depot.note).toBe('Joint au chat');
	expect(depot.fichiers).toHaveLength(1);
});

test('le flux se coupe : le début reste, « Réessayer » relance', async ({ page }) => {
	await ouvrir(page);
	await page.route('**/api/chat', (route) =>
		route.fulfill({
			status: 200,
			headers: { 'content-type': 'text/event-stream; charset=utf-8' },
			body: 'event: texte\ndata: {"type":"texte","delta":"Le début de la réponse"}\n\n'
		})
	);
	await envoyer(page, 'Raconte-moi Bongenoult');
	const rep = page.locator('.cg-msg--site', { hasText: 'Le début de la réponse' });
	await expect(rep).toContainText('Le début de la réponse');
	await expect(rep).toContainText('coupée');
	await page.unroute('**/api/chat');
	await rep.getByRole('button', { name: 'Réessayer' }).click();
	await expect(page.locator('.cg-msg--site').last()).toContainText('je suis là pour aider');
	await expect(rep).toHaveCount(1);
	await expect(rep.getByRole('button', { name: 'Réessayer' })).toHaveCount(0);
});

test('sans identifiants ni faux moteur : « pas encore branché », avec un lien pour déposer', async ({ page }) => {
	await ouvrir(page, SANS);
	await envoyer(page, 'Bonjour');
	const rep = page.locator('.cg-msg--site').last();
	await expect(rep).toContainText('pas encore branché');
	await expect(rep.getByRole('link', { name: 'Déposer' })).toHaveAttribute('href', '/deposer');
});

for (const largeur of [360, 768, 1024, 1440]) {
	test(`aucun débordement à ${largeur} px, panneau ouvert`, async ({ page }) => {
		await page.setViewportSize({ width: largeur, height: 800 });
		await page.goto(`${CHAT}/maquette/#/`);
		const deborde = () => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
		expect(await deborde()).toBeLessThanOrEqual(0);
		await page.getByRole('button', { name: 'Demander' }).click();
		await envoyer(page, 'Bonjour');
		await expect(page.locator('.cg-msg--site').last()).toContainText('je suis là pour aider');
		expect(await deborde()).toBeLessThanOrEqual(0);
		const hors = await page.evaluate(() =>
			[...document.querySelectorAll('#chat *')].filter((n) => n.getBoundingClientRect().right > innerWidth + 1).length
		);
		expect(hors).toBe(0);
		const tete = await page.locator('.cg-tete').boundingBox();
		expect(tete!.height).toBeLessThanOrEqual(60);
	});
}
