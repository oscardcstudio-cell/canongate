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

async function signer(page: Page, nom: string) {
	await page.locator('#chat-signe').click();
	await page.locator('#chat-nom').fill(nom);
	await page.locator('#chat-nom').press('Enter');
	await expect(page.locator('#chat-signe-nom')).toHaveText(nom);
}

async function joindre(page: Page, nom: string) {
	const avant = await page.locator('.cg-msg--note').count();
	await page.locator('#chat-fichiers').setInputFiles({ name: nom, mimeType: 'image/png', buffer: PNG });
	await expect(page.locator('.cg-msg--note')).toHaveCount(avant + 1);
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
	await signer(page, 'Paul E2E');
	const reponse = page.waitForResponse((r) => r.url().endsWith('/api/chat'));
	await envoyer(page, 'Bonjour');
	expect((await reponse).headers()['content-type']).toContain('text/event-stream');
	await expect(page.locator('.cg-msg--site').last()).toContainText('je suis là pour aider');
	await expect(page.locator('#chat-envoyer')).toBeEnabled();
	expect(await page.evaluate(() => localStorage.getItem('canon_nom'))).toBe('Paul E2E');
	await page.reload();
	await page.getByRole('button', { name: 'Demander' }).click();
	await expect(page.locator('#chat-signe-nom')).toHaveText('Paul E2E');
	await expect(page.locator('#chat-qui')).toBeHidden();
});

test('« ajoute Marie Test » : carte, la page la montre ; Annuler : la donnée revient', async ({ page, request }) => {
	await ouvrir(page);
	await signer(page, 'Paul E2E');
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

test('pièces jointes : chaque envoi devient un dépôt, tous partent avec le message (`depots`)', async ({ page, request }) => {
	await ouvrir(page);
	await signer(page, 'Joint E2E');
	await joindre(page, 'mariage 1952.png');
	await expect(page.locator('.cg-msg--note').last()).toContainText('Bien reçu : mariage 1952.png');
	await joindre(page, 'maison 1960.png');
	await expect(page.locator('.cg-joint')).toHaveCount(2);

	const demande = page.waitForRequest((r) => r.url().endsWith('/api/chat') && r.method() === 'POST');
	await envoyer(page, 'Ce sont les photos de mes grands-parents');
	const corps = (await demande).postDataJSON();
	expect(corps.depotId).toBeUndefined();
	expect(corps.depots).toHaveLength(2);
	for (const d of corps.depots) {
		expect(d.id).toMatch(/\S/);
		expect(d.cle).toMatch(/^[A-Za-z0-9-]{8,64}$/);
	}
	await expect(page.locator('.cg-msg--moi').last()).toContainText('mariage 1952.png, maison 1960.png');
	await expect(page.locator('.cg-joint')).toHaveCount(0);

	const tous = (await (await request.get(`${CHAT}/api/inbox`, { headers: BEARER })).json()) as any[];
	for (const d of corps.depots) {
		const depot = tous.find((x) => x.id === d.id);
		expect(depot).toBeTruthy();
		expect(depot.nom).toBe('Joint E2E');
		expect(depot.note).toBe('Joint au chat');
		expect(depot.fichiers).toHaveLength(1);
	}
});

test('pièces jointes : au-delà de trois envois avant un message, un message clair', async ({ page }) => {
	await ouvrir(page);
	for (const n of ['a.png', 'b.png', 'c.png']) await joindre(page, n);
	await page.locator('#chat-fichiers').setInputFiles({ name: 'd.png', mimeType: 'image/png', buffer: PNG });
	await expect(page.locator('.cg-msg--erreur').last()).toContainText('Trois envois de documents au plus');
	await expect(page.locator('.cg-joint')).toHaveCount(3);
});

test('une modification qui porte avant et après : une rangée par champ', async ({ page }) => {
	await ouvrir(page);
	const modif = {
		type: 'modification',
		groupe: 1,
		logIds: [1],
		jeton: 'x',
		resume: 'Modifié : Henri de Canongettes de Canecaude (prenom)',
		avant: { prenom: 'Henri' },
		apres: { prenom: 'Henri-Jean' }
	};
	await page.route('**/api/chat', (route) =>
		route.fulfill({
			status: 200,
			headers: { 'content-type': 'text/event-stream; charset=utf-8' },
			body: `event: modification
data: ${JSON.stringify(modif)}

event: fin
data: {"type":"fin","conversation":"c1"}

`
		})
	);
	await envoyer(page, 'Henri s’appelait Henri-Jean');
	const carte = page.locator('.cg-modif').last();
	await expect(carte.locator('.cg-aa-sujet')).toHaveText('Henri de Canongettes de Canecaude');
	await expect(carte.locator('.cg-aa dt')).toHaveText('Prénom');
	await expect(carte.locator('.cg-aa-avant')).toContainText('Henri');
	await expect(carte.locator('.cg-aa-apres')).toContainText('Henri-Jean');
});

test('l’arbre se redessine quand le chat écrit, sans perdre ce qu’on a déplié', async ({ page }) => {
	/* la vue d'ensemble de toute la famille a son adresse ; #/arbre seul ouvre l'arbre complet */
	await page.goto(`${CHAT}/maquette/#/arbre/ensemble`);
	const arbre = page.locator('.cg-arbre');
	await expect(arbre).toHaveAttribute('data-vue', 'ensemble');
	/* on déplie une branche repliée : c'est ce que le redessin doit garder */
	const plier = page.locator('[data-plier][aria-expanded="false"], [data-groupe][aria-expanded="false"]').first();
	const attr = (await plier.getAttribute('data-plier')) != null ? 'data-plier' : 'data-groupe';
	const id = await plier.getAttribute(attr);
	const deplie = () => page.locator(`[${attr}="${id}"]`);
	await plier.click();
	await expect(deplie()).toHaveAttribute('aria-expanded', 'true');
	const avant = await page.locator('.cg-arbre [data-id]').count();

	await page.getByRole('button', { name: 'Demander' }).click();
	await envoyer(page, 'ajoute Lucie Arbre');
	const carte = page.locator('.cg-modif').last();
	await expect(carte).toContainText('Lucie Arbre');
	await expect.poll(() => page.locator('.cg-arbre [data-id]').count()).toBe(avant + 1);
	await expect(deplie()).toHaveAttribute('aria-expanded', 'true');

	await carte.getByRole('button', { name: 'Annuler' }).click();
	await expect(carte).toHaveAttribute('data-etat', 'inactif');
	await expect.poll(() => page.locator('.cg-arbre [data-id]').count()).toBe(avant);
	await expect(deplie()).toHaveAttribute('aria-expanded', 'true');
});

test('l’arbre, détail d’une personne : le chat écrit, la personne regardée reste au centre', async ({ page }) => {
	await page.goto(`${CHAT}/maquette/#/arbre/gabriel`);
	const arbre = page.locator('.cg-arbre');
	await expect(arbre).toHaveAttribute('data-centre', 'gabriel');
	/* on met quelqu'un d'autre au centre : c'est ce que le redessin doit garder */
	const autre = page.locator('.cg-foyer .cg-pers[data-id]').first();
	const id = await autre.getAttribute('data-id');
	await autre.click();
	await expect(arbre).toHaveAttribute('data-centre', id!);
	const avant = Number(await arbre.getAttribute('data-personnes'));

	await page.getByRole('button', { name: 'Demander' }).click();
	await envoyer(page, 'ajoute Lucie Arbre');
	const carte = page.locator('.cg-modif').last();
	await expect(carte).toContainText('Lucie Arbre');
	await expect.poll(async () => Number(await page.locator('.cg-arbre').getAttribute('data-personnes'))).toBe(avant + 1);
	await expect(page.locator('.cg-arbre')).toHaveAttribute('data-centre', id!);

	await carte.getByRole('button', { name: 'Annuler' }).click();
	await expect(carte).toHaveAttribute('data-etat', 'inactif');
	await expect.poll(async () => Number(await page.locator('.cg-arbre').getAttribute('data-personnes'))).toBe(avant);
	await expect(page.locator('.cg-arbre')).toHaveAttribute('data-centre', id!);
});

test('l’arbre : de la vue d’ensemble au détail et retour, la recherche, la fiche', async ({ page }) => {
	await page.goto(`${CHAT}/maquette/#/arbre/ensemble`);
	const arbre = page.locator('.cg-arbre');
	await expect(arbre).toHaveAttribute('data-vue', 'ensemble');
	/* aucune largeur ne déborde : la page défile en hauteur */
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
	/* la recherche montre la personne dans la vue d'ensemble, sans la quitter */
	await page.getByRole('combobox', { name: 'Chercher une personne' }).fill('Gabriel-Melchior');
	await page.getByRole('option').first().click();
	const lien = page.locator('.cg-ens-rang.est-trouve a[data-id="gabriel"]');
	await expect(lien).toBeVisible();
	await expect(lien).toBeFocused();
	/* le détail en plus : sa famille, puis retour à toute la famille */
	await lien.click();
	await expect(page).toHaveURL(/#\/arbre\/gabriel$/);
	await expect(page.locator('.cg-arbre')).toHaveAttribute('data-centre', 'gabriel');
	await page.getByRole('link', { name: '← Toute la famille' }).click();
	await expect(page.locator('.cg-arbre')).toHaveAttribute('data-vue', 'ensemble');
	await expect(page.locator('.cg-ens-rang.est-trouve a[data-id="gabriel"]')).toBeVisible();
	/* toucher la personne au centre du détail ouvre sa fiche */
	await page.goto(`${CHAT}/maquette/#/arbre/gabriel`);
	await page.locator('.cg-centre .ui-label').first().click();
	await expect(page).toHaveURL(/#\/personne\/gabriel$/);
});

test('l’arbre complet : le sélecteur y mène, toutes les personnes reliées sont dessinées, la recherche choisit', async ({ page }) => {
	await page.goto(`${CHAT}/maquette/#/arbre/ensemble`);
	await page.getByRole('link', { name: 'Arbre complet' }).click();
	await expect(page).toHaveURL(/#\/arbre$/);
	const vue = page.locator('.cg-complet');
	await expect(vue).toHaveAttribute('data-vue', 'complet');
	/* family-chart se charge depuis le CDN (version figée, SRI) puis dessine une case par personne reliée */
	await expect.poll(() => page.locator('.cg-cc').count(), { timeout: 20000 }).toBeGreaterThan(10);
	expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBe(0);
	await page.getByRole('combobox', { name: 'Chercher une personne' }).fill('Gabriel-Melchior');
	await page.getByRole('option').first().click();
	await expect(page.locator('.cg-cc.est-choisi[data-cc-id="gabriel"]').first()).toBeVisible();
	const fiche = page.locator('.cg-complet-fiche');
	await expect(fiche.getByRole('link', { name: 'Voir sa famille' })).toHaveAttribute('href', '#/arbre/gabriel');
	await page.getByRole('link', { name: 'Vue d’ensemble' }).click();
	await expect(page.locator('.cg-arbre')).toHaveAttribute('data-vue', 'ensemble');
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

test('sans identifiants ni faux moteur : « pas encore branché », un seul bouton, un seul avis', async ({ page }) => {
	await ouvrir(page, SANS);
	await envoyer(page, 'Bonjour');
	const rep = page.locator('.cg-msg--site').last();
	await expect(rep).toContainText('pas encore branché');
	await expect(rep.getByRole('button', { name: 'Envoyer comme dépôt' })).toBeVisible();
	await expect(rep.getByRole('link', { name: 'Déposer' })).toHaveCount(0);
	/* un second essai remplace l'avis au lieu de l'empiler */
	await page.getByRole('button', { name: 'Envoyer', exact: true }).click();
	await expect(page.locator('.cg-msg--site', { hasText: 'pas encore branché' })).toHaveCount(1);
});

for (const largeur of [320, 360, 768, 1024, 1440]) {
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
