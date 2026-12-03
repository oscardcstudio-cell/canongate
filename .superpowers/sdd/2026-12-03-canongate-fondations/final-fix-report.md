# Final fix wave, Canongate étape 1

Commandes de fin : `npm run check` (0 erreur, 1032 fichiers), `npm test` (13 fichiers, 100 tests verts), `npm run test:scripts` (12/12), `npx playwright test` (23/23, BODY_SIZE_LIMIT=16M, dont le fichier de 9 Mo en morceaux de 8 Mo).

1. Vivants : `visibility.ts` (`voitTout`, `estMasquee`, `presentPerson`) ; `fiches.ts` (listIndex, loadPerson, loadPlace prennent `viewer`, défaut = masqué) ; pages personnes et lieux passent `locals.session`. Vivant masqué : prénom seul, ni dates, résidences, lieux, notes, événements, sources ; relatifs en prénom ; fiche d'un lieu sans résidents ni événements de vivants. Tests : `fiches.test.ts` (5 cas, dont éditeur/admin voient tout).
2. Dockerfile `BODY_SIZE_LIMIT=16M` ; playwright.config.ts aussi (avant : Infinity). Test 12 Mo (vitest) et 9 Mo (e2e) verts.
3. hooks : 405 sur GET et DELETE de `/api/depot/fichiers/**` (chemin décodé, sans casse). `tus.ts` : `onUploadCreate` refuse en 413 (message français) si espace libre (statfs) moins taille déclarée < 500 Mo ; `/deposer` affiche le message. Tests : 405 (4 écritures), refus 413 / acceptation 201 avec statfs simulé (`volume.libre`).
4. `cle` (UUID par dépôt, gardée entre essais, régénérée après « Déposer autre chose ») stockée dans depot.json ; `creerDepot` idempotent, aussi pour deux appels simultanés et fichiers déjà déplacés ; clé mal formée = 400. Tests : même clé deux fois (fichiers), note seule en parallèle, POST /api/depot deux 201 même id.
5. Rien (contrôleur).
a. `client.ts` : import de démo dans `db.transaction` (Postgres et PGlite).
b. `scripts/seed-demo.ts` supprimé ; référence retirée du plan.
c. Liens de source : `href` seulement si http(s) (personnes, lieux).
d. `nomSur` : CON, PRN, AUX, NUL, COM1-9, LPT1-9 (casse libre, avec ou sans extension) préfixés `_` ; test.
e. `maquette/js/archives.js` : « Je l'ai » = `/deposer?sujet=<titre>` (via `CG.lienDepotSujet`) ; « Déposer maintenant » portait déjà `?lien=persons|places:<id>` selon ctx (inchangé).
