// Audit UX du 6 décembre 2026 : chaque vue du site en ligne, 4 largeurs, clair et sombre.
// node scripts/captures/audit-ux.mjs [base] [dossier] [préfixe de vue]   (SANS=deposer,... saute des vues, ex. sur un serveur statique)
import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const BASE = process.argv[2] || 'https://canongate-production.up.railway.app';
const OUT = process.argv[3] || 'maquette/assets/captures/audit-2026-12-06';
mkdirSync(OUT, { recursive: true });

const VUES = [
  ['accueil', '/maquette/#/'],
  ['arbre', '/maquette/#/arbre'],
  ['carte', '/maquette/#/carte'],
  ['recits', '/maquette/#/recits'],
  ['documents', '/maquette/#/documents'],
  ['personne-andre', '/maquette/#/personne/andre'],
  ['personne-louis', '/maquette/#/personne/louis'],
  ['lieu-canecaude', '/maquette/#/lieu/canecaude'],
  ['recit-depart', '/maquette/#/recit/depart-1772'],
  ['document-d2', '/maquette/#/document/d2'],
  ['document-d7', '/maquette/#/document/d7'],
  ['documents-sources', '/maquette/#/documents/sources'],
  ['deposer', '/deposer'],
];
const LARGEURS = [360, 768, 1024, 1440];
const THEMES = ['light', 'dark'];
const seul = process.argv[4];
const SANS = (process.env.SANS || '').split(',').filter(Boolean);

const b = await chromium.launch({ channel: 'chrome' });
for (const theme of THEMES) {
  const ctx = await b.newContext({ colorScheme: theme });
  for (const w of LARGEURS) {
    const pg = await ctx.newPage();
    await pg.setViewportSize({ width: w, height: w < 768 ? 780 : 900 });
    for (const [nom, chemin] of VUES) {
      if (seul && !nom.startsWith(seul)) continue;
      if (SANS.includes(nom)) continue;
      const [p, h] = chemin.split('#');
      const url = BASE + p + '?theme=' + theme + (h ? '#' + h : '');
      try {
        await pg.goto('about:blank');
        await pg.goto(url, { waitUntil: 'networkidle', timeout: 45000 });
      } catch (e) { console.log('lent', nom, w, theme); }
      await pg.waitForTimeout(1800);
      const f = join(OUT, `${nom}-${w}-${theme}.png`);
      await pg.screenshot({ path: f, fullPage: !['carte', 'arbre'].includes(nom) });
      console.log(f);
    }
    // panneau Demander
    if (!seul || seul === 'chat') {
      await pg.goto(BASE + '/maquette/?theme=' + theme + '#/', { waitUntil: 'networkidle' });
      await pg.waitForTimeout(1000);
      await pg.goto('about:blank'); await pg.goto(BASE + '/maquette/?theme=' + theme + '#/', { waitUntil: 'networkidle' }); await pg.waitForTimeout(1500); await pg.evaluate(() => document.querySelector('[data-chat-ouvrir]').click());
      await pg.waitForTimeout(800);
      await pg.screenshot({ path: join(OUT, `chat-${w}-${theme}.png`) });
    }
    await pg.close();
  }
  await ctx.close();
}
await b.close();
