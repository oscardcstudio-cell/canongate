// Remplit la base pointée par DATABASE_URL avec le jeu de démo (maquette/data.js).
// Usage : npx tsx scripts/seed-demo.ts
import { getDb } from '../src/lib/server/db/client';
import { importDemo } from '../src/lib/server/import/demo';
import { loadCanonData } from '../src/lib/server/import/load-canon-data';

const report = await importDemo(await getDb(), loadCanonData());
console.log(report);
process.exit(0);
