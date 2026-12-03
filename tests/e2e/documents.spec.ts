import { expect, test } from '@playwright/test';

// Site ouvert, maquette servie par l'app : chaque document s'ouvre, depuis la ligne, l'icône ou le titre.
test.use({ baseURL: 'http://localhost:4611' });

test('chaque document s’ouvre et montre son aperçu', async ({ page }) => {
	const erreurs: string[] = [];
	page.on('pageerror', (e) => erreurs.push(String(e)));
	await page.goto('/maquette/#/documents');
	await expect(page.locator('tr[data-doc]')).toHaveCount(5);
	await expect(page.locator('tr[data-doc="d6"]')).toHaveCount(0);

	// la ligne entière (ici la cellule de l'état) ouvre le document
	await page.locator('tr[data-doc="d1"] td[data-label="État"]').click();
	await expect(page).toHaveURL(/#\/document\/d1$/);
	await expect(page.getByRole('heading', { level: 1 })).toHaveText('Notice Chaix d\'Est-Ange, t. 8');
	const lien = page.getByRole('link', { name: /Consulter la source/ });
	await expect(lien).toHaveAttribute('href', 'https://archive.org/details/dictionnairedesf08chai');
	await expect(lien).toHaveAttribute('target', '_blank');

	// retour : la ligne du document est désignée
	await page.getByRole('link', { name: '← Retour aux documents' }).click();
	await expect(page).toHaveURL(/#\/documents\/doc\/d1$/);

	// l'icône ouvre le blason, dessiné
	await page.locator('tr[data-doc="d5"] .cg-doc-ico').click();
	await expect(page).toHaveURL(/#\/document\/d5$/);
	await expect(page.locator('.cg-docv-blason svg[role="img"]')).toBeVisible();

	// au clavier : le titre est un lien
	await page.goto('/maquette/#/documents');
	await page.locator('tr[data-doc="d3"] a.cg-doc').focus();
	await page.keyboard.press('Enter');
	await expect(page.getByRole('link', { name: /Consulter la source/ })).toHaveAttribute('href', 'https://fr.wikipedia.org/wiki/Allonne_(Oise)');

	// manquant : ce qu'on cherche, et « Je l'ai » vers le dépôt
	await page.goto('/maquette/#/document/d2');
	await expect(page.getByRole('link', { name: 'Je l’ai' })).toHaveAttribute('href', '/deposer?sujet=' + encodeURIComponent('Acte de mariage, Beauvais, 24 mars 1772'));
	expect(erreurs).toEqual([]);
});

test('le fichier d’un document inconnu ou non validé : 404', async ({ request }) => {
	expect((await request.get('/documents/d1/fichier')).status()).toBe(404);
	expect((await request.get('/documents/inconnu/fichier')).status()).toBe(404);
});
