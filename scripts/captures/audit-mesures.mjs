// Mesure mécanique du site : débordement horizontal, en-tête sur deux lignes, cibles tactiles, erreurs console, mot « archive ».
// node scripts/captures/audit-mesures.mjs [url de base]   (défaut : le site en ligne)
import { chromium } from '@playwright/test';

const BASE = process.argv[2] || 'https://canongate-production.up.railway.app';
const LARGEURS = [360, 768, 1024, 1440];
const THEMES = ['dark', 'light'];
const VUES = ['', 'arbre', 'carte', 'recits', 'documents'];

const navigateur = await chromium.launch({ channel: 'chrome' });
const resultats = [];

async function mesurer(page, nom) {
	return page.evaluate((nom) => {
		const doc = document.documentElement;
		const vw = doc.clientWidth;
		const deborde = [];
		for (const el of document.querySelectorAll('body *')) {
			const r = el.getBoundingClientRect();
			if (!r.width || getComputedStyle(el).visibility === 'hidden') continue;
			if (r.right > vw + 1 || r.left < -1) {
				// on ne garde que le plus haut élément fautif (pas ses enfants), hors conteneurs qui défilent
				let p = el.parentElement, dedans = false;
				while (p) { const s = getComputedStyle(p); if (/(auto|scroll|hidden|clip)/.test(s.overflowX)) { dedans = true; break; } p = p.parentElement; }
				if (!dedans) deborde.push(`${el.tagName.toLowerCase()}.${[...el.classList].join('.')} [${Math.round(r.left)}→${Math.round(r.right)}]`);
			}
		}
		const tete = document.querySelector('.cg-tete');
		const petites = [];
		if (vw < 700) for (const el of document.querySelectorAll('a, button, input, select, textarea, summary, [role=button]')) {
			const r = el.getBoundingClientRect();
			if (!r.width || !r.height) continue;
			if (el.closest('[hidden],[inert]')) continue;
			if (el.matches('.cg-saut')) continue;
			if (r.height < 32 || r.width < 32) petites.push(`${el.tagName.toLowerCase()}.${[...el.classList].slice(0, 2).join('.')} "${(el.textContent || el.getAttribute('aria-label') || '').trim().slice(0, 25)}" ${Math.round(r.width)}×${Math.round(r.height)}`);
		}
		const texte = document.body.innerText;
		return {
			nom,
			scrollX: doc.scrollWidth > vw + 1 ? `${doc.scrollWidth} > ${vw}` : null,
			deborde: deborde.slice(0, 8),
			teteHaut: tete ? Math.round(tete.getBoundingClientRect().height) : null,
			petites: [...new Set(petites)].slice(0, 12),
			archive: /archive/i.test(texte) ? (texte.match(/.{0,40}archive.{0,40}/i) || [''])[0] : null
		};
	}, nom);
}

for (const theme of THEMES) for (const w of LARGEURS) {
	const page = await navigateur.newPage({ viewport: { width: w, height: 900 } });
	const erreurs = [];
	page.on('console', (m) => { if (m.type() === 'error') erreurs.push(m.text().slice(0, 140)); });
	page.on('pageerror', (e) => erreurs.push('pageerror ' + String(e).slice(0, 140)));
	for (const v of VUES) {
		await page.goto(`${BASE}/maquette/?theme=${theme}#/${v}`, { waitUntil: 'networkidle' }).catch(() => {});
		await page.waitForTimeout(1500);
		resultats.push({ theme, w, ...(await mesurer(page, v || 'accueil')) });
	}
	// premières fiches : une personne, un lieu, un récit, un document
	for (const [vue, sel] of [['arbre', 'a[href^="#/personne/"]'], ['carte', 'a[href^="#/lieu/"]'], ['recits', 'a[href^="#/recit/"]'], ['documents', 'a[href^="#/document/"]']]) {
		await page.goto(`${BASE}/maquette/?theme=${theme}#/${vue}`, { waitUntil: 'networkidle' }).catch(() => {});
		await page.waitForTimeout(1200);
		const href = await page.$eval(sel, (a) => a.getAttribute('href')).catch(() => null);
		if (!href) { resultats.push({ theme, w, nom: `${vue}→fiche`, manque: `aucun lien ${sel}` }); continue; }
		await page.goto(`${BASE}/maquette/?theme=${theme}${href}`, { waitUntil: 'networkidle' }).catch(() => {});
		await page.waitForTimeout(1200);
		resultats.push({ theme, w, ...(await mesurer(page, href)) });
	}
	await page.goto(`${BASE}/deposer`, { waitUntil: 'networkidle' }).catch(() => {});
	resultats.push({ theme, w, ...(await mesurer(page, '/deposer')) });
	resultats.push({ theme, w, nom: 'console', erreurs: [...new Set(erreurs)] });
	await page.close();
}
await navigateur.close();

for (const r of resultats) {
	const pb = [];
	if (r.scrollX) pb.push(`DÉFILEMENT HORIZONTAL ${r.scrollX}`);
	if (r.deborde?.length) pb.push(`déborde: ${r.deborde.join(' | ')}`);
	if (r.teteHaut && r.teteHaut > 72) pb.push(`en-tête ${r.teteHaut}px`);
	if (r.petites?.length) pb.push(`cibles<32: ${r.petites.join(' | ')}`);
	if (r.archive) pb.push(`« archive »: ${r.archive}`);
	if (r.manque) pb.push(r.manque);
	if (r.erreurs?.length) pb.push(`erreurs: ${r.erreurs.join(' | ')}`);
	if (pb.length) console.log(`[${r.theme} ${r.w}] ${r.nom}\n   ${pb.join('\n   ')}`);
}
