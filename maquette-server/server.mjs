// Serveur provisoire : sert la maquette derrière le code familial, en attendant l'application (étape 1).
// Aucune dépendance. Variables : PORT ; CANON_ACCESS_CODE + CANON_SESSION_SECRET seulement pour réactiver un code d'accès.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { createHmac, timingSafeEqual } from 'node:crypto';
import { join, normalize, extname, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const RACINE = join(dirname(fileURLToPath(import.meta.url)), '..', 'maquette');
const CODE = process.env.CANON_ACCESS_CODE;
const SECRET = process.env.CANON_SESSION_SECRET;
const PORT = Number(process.env.PORT || 4518);
// Sans CANON_ACCESS_CODE, le site est ouvert (choix d'Oscar) ; le code n'est actif que si la variable existe.
const PORTE = Boolean(CODE && SECRET);

const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8'
};
const DUREE = 90 * 24 * 3600;

const signer = (v) => createHmac('sha256', SECRET).update(v).digest('hex');
function sessionValide(cookieHeader = '') {
  const m = /(?:^|;\s*)canon_session=([^;]+)/.exec(cookieHeader);
  if (!m) return false;
  const [expire, sig] = decodeURIComponent(m[1]).split('.');
  if (!expire || !sig || Number(expire) < Date.now() / 1000) return false;
  const attendu = Buffer.from(signer(expire));
  const recu = Buffer.from(sig);
  return attendu.length === recu.length && timingSafeEqual(attendu, recu);
}

const pageConnexion = (erreur) => `<!doctype html><html lang="fr"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Canongate</title>
<link rel="stylesheet" href="/ui-tokens/tokens.css"><link rel="stylesheet" href="/ui-tokens/components.css">
<style>body{display:grid;place-items:center;min-height:100vh;margin:0}form{display:grid;gap:var(--s-4,16px);width:min(92vw,420px);font-size:1.15rem}
input,button{font-size:1.15rem;min-height:52px}h1{font-weight:300;margin:0}p{margin:0;opacity:.75}</style></head>
<body><form method="post" action="/connexion">
<h1>de Canongettes de Canecaude</h1><p>Archive de la famille. Entrez le code familial.</p>
<input class="ui-input" name="code" type="password" autocomplete="current-password" autofocus required aria-label="Code familial">
${erreur ? '<p role="alert">Ce n’est pas le bon code.</p>' : ''}
<button class="ui-btn" type="submit">Entrer</button></form></body></html>`;

async function lireCorps(req) {
  let corps = '';
  for await (const morceau of req) { corps += morceau; if (corps.length > 4096) break; }
  return new URLSearchParams(corps);
}

async function servirFichier(res, chemin) {
  const propre = normalize(decodeURIComponent(chemin)).replace(/^([/\\])+/, '');
  if (propre.split(/[/\\]/).includes('..')) { res.writeHead(400).end(); return; }
  let fichier = join(RACINE, propre || 'index.html');
  try {
    if ((await stat(fichier)).isDirectory()) fichier = join(fichier, 'index.html');
    const contenu = await readFile(fichier);
    res.writeHead(200, { 'content-type': TYPES[extname(fichier)] || 'application/octet-stream', 'cache-control': 'no-cache' }).end(contenu);
  } catch {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' }).end('Introuvable');
  }
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  if (url.pathname === '/robots.txt') return res.writeHead(200, { 'content-type': 'text/plain' }).end('User-agent: *\nDisallow: /\n');
  if (url.pathname === '/health') return res.writeHead(200, { 'content-type': 'application/json' }).end('{"ok":true}');
  if (url.pathname.startsWith('/ui-tokens/')) return servirFichier(res, url.pathname);
  if (url.pathname === '/connexion' && req.method === 'POST') {
    const code = (await lireCorps(req)).get('code') || '';
    const a = Buffer.from(code.trim().toLowerCase()), b = Buffer.from(CODE.toLowerCase());
    if (a.length === b.length && timingSafeEqual(a, b)) {
      const expire = String(Math.floor(Date.now() / 1000) + DUREE);
      res.writeHead(303, {
        location: '/',
        'set-cookie': `canon_session=${encodeURIComponent(expire + '.' + signer(expire))}; Path=/; Max-Age=${DUREE}; HttpOnly; Secure; SameSite=Lax`
      });
      return res.end();
    }
    return res.writeHead(401, { 'content-type': 'text/html; charset=utf-8' }).end(pageConnexion(true));
  }
  res.setHeader('x-robots-tag', 'noindex');
  if (PORTE && !sessionValide(req.headers.cookie)) {
    return res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'x-robots-tag': 'noindex' }).end(pageConnexion(false));
  }
  return servirFichier(res, url.pathname);
}).listen(PORT, () => console.log(`maquette sur :${PORT}`));
