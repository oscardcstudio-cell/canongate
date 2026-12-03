// Remplit la base pointée par DATABASE_URL avec le jeu de démo (maquette/data.js).
// Usage : npx tsx scripts/seed-demo.ts
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { getDb } from '../src/lib/server/db/client';
import { importDemo, type CanonData } from '../src/lib/server/import/demo';

const path = fileURLToPath(new URL('../maquette/data.js', import.meta.url));
const win: { CANON_DATA?: CanonData } = {};
new Function('window', readFileSync(path, 'utf8'))(win);
if (!win.CANON_DATA) throw new Error('maquette/data.js ne définit pas window.CANON_DATA');

const report = await importDemo(getDb(), win.CANON_DATA);
console.log(report);
process.exit(0);
