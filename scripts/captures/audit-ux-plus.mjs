// Audit UX, vues complémentaires : arbre complet, récit en cours de lecture, détails.
import { chromium } from '@playwright/test';
// node scripts/captures/audit-ux-plus.mjs [base] [dossier]
const BASE = process.argv[2] || 'https://canongate-production.up.railway.app';
const OUT = (process.argv[3] || 'maquette/assets/captures/audit-2026-12-06') + '/';
const b = await chromium.launch({ channel: 'chrome' });
async function page(w, theme) {
  const ctx = await b.newContext({ colorScheme: theme });
  const pg = await ctx.newPage();
  await pg.setViewportSize({ width: w, height: w < 768 ? 780 : 900 });
  return pg;
}
async function go(pg, h, theme) {
  await pg.goto(BASE + '/maquette/?theme=' + theme + '#' + h, { waitUntil: 'networkidle', timeout: 45000 }).catch(() => {});
  await pg.waitForTimeout(2200);
}
for (const theme of ['light', 'dark']) {
  for (const w of [360, 1440]) {
    const pg = await page(w, theme);
    await go(pg, '/arbre/complet', theme);
    await pg.screenshot({ path: OUT + `plus-arbre-complet-${w}-${theme}.png` });
    await go(pg, '/arbre', theme);
    await pg.evaluate(() => window.scrollTo(0, 600));
    await pg.waitForTimeout(600);
    await pg.screenshot({ path: OUT + `plus-arbre-defile-${w}-${theme}.png` });
    await go(pg, '/recit/depart-1772', theme);
    await pg.evaluate(() => window.scrollTo(0, document.body.scrollHeight * 0.45));
    await pg.waitForTimeout(1800);
    await pg.screenshot({ path: OUT + `plus-recit-milieu-${w}-${theme}.png` });
    await go(pg, '/personne/andre', theme);
    const enf = pg.locator('text=Philippine-Anne').first();
    await enf.scrollIntoViewIfNeeded().catch(() => {});
    await pg.waitForTimeout(500);
    await pg.screenshot({ path: OUT + `plus-andre-enfants-${w}-${theme}.png` });
    await go(pg, '/', theme);
    await pg.screenshot({ path: OUT + `plus-accueil-ecran1-${w}-${theme}.png` });
    await pg.context().close();
  }
}
await b.close();
