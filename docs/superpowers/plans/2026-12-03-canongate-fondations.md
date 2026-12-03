# Canongate — Fondations (étape 1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une application en ligne qui stocke l'histoire de la famille (personnes, liens, lieux, événements à dates floues, sources, journal réversible), importe un arbre GEDCOM, affiche les fiches personne et lieu en lecture, et laisse toute la famille déposer documents et notes (sans limite de taille par fichier) dans une boîte de réception que le CLI d'Oscar traite depuis son ordinateur.

**Architecture:** Une seule application SvelteKit (adaptateur node) déployée sur Railway avec Postgres. Le domaine (dates floues, positions à une année, visibilité des vivants, journal) vit dans `src/lib/domain/` en fonctions pures testées ; l'accès base dans `src/lib/server/db/` via Drizzle. Les tests de base tournent sur PGlite (Postgres en mémoire), sans serveur.

**Tech Stack:** Node 24 (image Docker `node:24-slim`), SvelteKit 3 / Svelte 5 (config kit dans `vite.config.ts`, pas de `svelte.config.js`), TypeScript strict, Drizzle ORM + drizzle-kit, Postgres 16 (Railway), PGlite pour les tests, Vitest, Playwright, `read-gedcom` pour l'import.

**Spec:** [docs/superpowers/specs/2026-12-03-canongate-design.md](../specs/2026-12-03-canongate-design.md)

## Global Constraints

- Repo public : jamais de données de famille réelles versionnées ; seul `maquette/data.js` (historique sourcé) sert de jeu de démo. Dossiers ignorés : `data/private/`, `uploads/`, `.env*`.
- Statut de tout fait : `fait` | `deduction` | `non_verifie` | `legende` | `temoignage`.
- Dates floues acceptées : `1772`, `1772-03`, `1772-03-24`, `vers 1750`, `avant 1790`, `après 1790`, `entre 1802 et 1805`.
- Toute écriture passe par `applyChange` et laisse une ligne dans `change_log` (avant, après, auteur, origine `form` | `chat` | `import`).
- Une personne `vivant = true` n'est visible que des membres connectés ; jamais rendue dans une page sans session.
- Interface en français ; corps de texte ≥ 18 px (repris de la maquette).

## Review Focus

- Deux personnes de même prénom dans la même lignée (deux « Pierre de Canongettes ») : les liens et l'import ne doivent jamais les fusionner → test dans Task 5.
- Dates floues mélangées dans une même frise (`vers 1750` avant `1750-06-01`, `avant 1790` avant `1790`) : tri stable et lisible → test dans Task 1.
- Personne sans aucune résidence ni décès connu : la carte ne la place nulle part plutôt que de l'inventer → test dans Task 4.
- Graphies et accents (`Canongétes`, `Canongettes`, `Canongette`) : la recherche par nom les retrouve toutes → test dans Task 3.
- Annuler une modification déjà suivie d'une autre sur la même fiche : refus explicite, pas d'écrasement silencieux → test dans Task 3.
- Vidéo de plusieurs Go envoyée depuis un téléphone dont la connexion coupe : l'envoi reprend où il s'était arrêté, rien n'est perdu ni dupliqué → test de reprise dans Task 7.

---

### Task 1: Squelette de l'app et dates floues

**Files:**
- Create: `package.json`, `svelte.config.js`, `vite.config.ts`, `tsconfig.json` (via `npx sv create . --template minimal --types ts`, puis `npm i -D @sveltejs/adapter-node vitest`)
- Create: `src/lib/domain/fuzzy-date.ts`
- Test: `src/lib/domain/fuzzy-date.test.ts`

**Interfaces:**
- Produces: `type FuzzyDate = { kind: 'exact' | 'about' | 'before' | 'after' | 'between'; from: string; to?: string }` (dates ISO partielles `YYYY`, `YYYY-MM`, `YYYY-MM-DD`) ; `parseFuzzyDate(input: string): FuzzyDate | null` ; `sortKey(d: FuzzyDate): number` ; `formatFuzzyDate(d: FuzzyDate): string` ; `yearRange(d: FuzzyDate): [number, number]`.

- [ ] **Step 1: Write the failing tests**

```ts
expect(parseFuzzyDate('vers 1750')).toEqual({ kind: 'about', from: '1750' });
expect(parseFuzzyDate('entre 1802 et 1805')).toEqual({ kind: 'between', from: '1802', to: '1805' });
expect(parseFuzzyDate('1772-03-24')).toEqual({ kind: 'exact', from: '1772-03-24' });
expect(parseFuzzyDate('avant 1790')).toEqual({ kind: 'before', from: '1790' });
expect(parseFuzzyDate('n’importe quoi')).toBeNull();
expect(formatFuzzyDate({ kind: 'exact', from: '1772-03-24' })).toBe('24 mars 1772');
expect(formatFuzzyDate({ kind: 'about', from: '1750' })).toBe('vers 1750');
expect(yearRange({ kind: 'about', from: '1750' })).toEqual([1745, 1755]);
const order = ['1750-06-01', 'vers 1750', 'avant 1790', '1790'].map(s => parseFuzzyDate(s)!).sort((a, b) => sortKey(a) - sortKey(b)).map(formatFuzzyDate);
expect(order).toEqual(['vers 1750', '1er juin 1750', 'avant 1790', '1790']);
```

- [ ] **Step 2: Run** `npx vitest run src/lib/domain/fuzzy-date.test.ts` — Expected: FAIL (module introuvable).
- [ ] **Step 3: Implement** `fuzzy-date.ts`. Règle de tri : clé = année × 10 000 + mois × 100 + jour ; `about` = début d'année − 0,5 ; `before X` = X − 1 ; `after X` = X + 0,5 ; `between` = milieu. Marge de `about` : ± 5 ans.
- [ ] **Step 4: Run** même commande — Expected: PASS.
- [ ] **Step 5: Commit** `feat: squelette SvelteKit et dates floues`

### Task 2: Schéma de base

**Files:**
- Create: `src/lib/server/db/schema.ts`, `src/lib/server/db/client.ts`, `drizzle.config.ts`, `drizzle/` (migrations générées)
- Test: `src/lib/server/db/schema.test.ts`

**Interfaces:**
- Consumes: `FuzzyDate` (stocké en `jsonb`).
- Produces: tables `persons(id text pk, given text, surname text, name_variants text[], sex text, living bool, portrait_doc_id text null, notes text)`, `unions(id, a_id, b_id, kind, date jsonb)`, `filiations(parent_id, child_id, kind, status)`, `places(id, name, historic_names text[], lat real, lng real, kind)`, `events(id, kind, date jsonb, place_id null, title, status)`, `event_persons(event_id, person_id, role)`, `sources(id, label, url null, kind)`, `fact_sources(fact_table, fact_id, source_id)`, `residences(id, person_id, place_id, from jsonb, to jsonb, status)`, `documents(id, title, kind, date jsonb, storage_key, transcript, status, uploaded_by)`, `document_links(document_id, target_table, target_id)`, `change_log(id serial, at timestamptz, author, origin, table_name, row_id, before jsonb, after jsonb, undone_at null)`, `users(id, email, role)` ; `createTestDb(): Promise<Db>` (PGlite + migrations).

- [ ] **Step 1: Write the failing test** : `createTestDb()` puis insertion d'une personne, d'un lieu, d'un événement daté `{kind:'about',from:'1750'}` relié à la personne ; relecture → mêmes valeurs, `date.kind === 'about'`.
- [ ] **Step 2: Run** `npx vitest run src/lib/server/db` — FAIL.
- [ ] **Step 3: Implement** schéma Drizzle, `npx drizzle-kit generate`, `createTestDb` applique `drizzle/` sur PGlite.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: schéma de l'archive`

### Task 3: Écritures journalisées, annulation, recherche par nom

**Files:**
- Create: `src/lib/server/archive/changes.ts`, `src/lib/server/archive/search.ts`
- Test: `src/lib/server/archive/changes.test.ts`, `src/lib/server/archive/search.test.ts`

**Interfaces:**
- Consumes: `Db`, tables de Task 2.
- Produces: `type Change = { table: TableName; rowId: string; op: 'insert' | 'update' | 'delete'; values?: Record<string, unknown> }` ; `applyChange(db: Db, change: Change, author: string, origin: 'form' | 'chat' | 'import'): Promise<{ logId: number }>` ; `undoChange(db: Db, logId: number, author: string): Promise<{ ok: true } | { ok: false; reason: 'already_undone' | 'superseded' }>` ; `searchPersons(db: Db, q: string): Promise<PersonRow[]>`.

- [ ] **Step 1: Write the failing tests**
  - update d'un nom → `change_log` contient `before.given === 'Pierre'`, `after.given === 'Pierre-Jean'` ;
  - `undoChange` → la ligne revient à `Pierre`, `undone_at` non nul ;
  - deux updates successifs, annuler le premier → `{ ok: false, reason: 'superseded' }`, fiche inchangée ;
  - `searchPersons(db, 'canongette')` retrouve `Canongétes`, `Canongettes`, `Canongette` (normalisation : minuscules, sans accents, `s` final optionnel, recherche aussi dans `name_variants`).
- [ ] **Step 2: Run** `npx vitest run src/lib/server/archive` — FAIL.
- [ ] **Step 3: Implement** en une transaction par changement ; extension `unaccent` indisponible sous PGlite → normalisation en JS + colonne `search_key` remplie à l'écriture.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: journal réversible et recherche par nom`

### Task 4: Positions à une année et visibilité des vivants

**Files:**
- Create: `src/lib/domain/positions.ts`, `src/lib/domain/visibility.ts`
- Test: `src/lib/domain/positions.test.ts`, `src/lib/domain/visibility.test.ts`

**Interfaces:**
- Consumes: `FuzzyDate`, `yearRange`.
- Produces: `type Status = 'fait' | 'deduction' | 'non_verifie' | 'legende' | 'temoignage'` ; `type Residence = { personId: string; placeId: string; from: number; to: number; status: Status }` ; `type PersonLite = { id: string; deathYear?: number }` ; `positionsAt(year: number, residences: Residence[], persons: PersonLite[]): Array<{ personId: string; placeId: string; status: Status }>` (statut absent dans `data.js` = `fait`) ; `canSee(person: { living: boolean }, viewer: { role: Role } | null): boolean`.

- [ ] **Step 1: Write the failing tests** (sur les données de `maquette/data.js`, chargées en fixture via `tests/fixtures/canon-data.ts` qui évalue le fichier et convertit `{personne, lieu, de, a, statut}` en `Residence`)
  - `positionsAt(1771, …)` place `andre` à `villardonnel`, `positionsAt(1773, …)` à `beauvais`, `positionsAt(1780, …)` à `bongenoult` ;
  - `positionsAt(1802, …)` ne contient plus `andre` (décès 1801) ;
  - une personne sans résidence n'apparaît jamais ;
  - `louis` en 1590 est à `ecosse` avec `status: 'legende'` ;
  - `canSee({ living: true }, null) === false`, `canSee({ living: true }, { role: 'lecteur' }) === true`, `canSee({ living: false }, null) === false` (tout le site est privé).
- [ ] **Step 2: Run** `npx vitest run src/lib/domain` — FAIL.
- [ ] **Step 3: Implement** : dernière résidence dont le début ≤ année ≤ fin, bornée par l'année de décès quand elle existe.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: positions sur la carte et visibilité`

### Task 5: Import du jeu de démo et import GEDCOM

**Files:**
- Create: `src/lib/server/import/demo.ts`, `src/lib/server/import/gedcom.ts`, `scripts/seed-demo.ts`, `tests/fixtures/mini.ged` (GEDCOM 5.5.1 fictif : deux homonymes « Pierre » père et fils, un mariage, une date `ABT 1750`, une date `BET 1802 AND 1805`)
- Test: `src/lib/server/import/import.test.ts`

**Interfaces:**
- Consumes: `applyChange` (origine `import`), `parseFuzzyDate`.
- Produces: `importDemo(db: Db, data: CanonData): Promise<ImportReport>` ; `importGedcom(db: Db, text: string, author: string): Promise<ImportReport>` avec `ImportReport = { persons: number; places: number; events: number; warnings: string[] }`.

- [ ] **Step 1: Write the failing tests**
  - `importDemo` sur `maquette/data.js` → 13 personnes, 8 lieux, 13 événements ; statuts conservés ;
  - `importGedcom(mini.ged)` → les deux Pierre restent deux personnes distinctes reliées parent → enfant ;
  - `ABT 1750` devient `{kind:'about',from:'1750'}`, `BET 1802 AND 1805` devient `between` ;
  - un deuxième import du même fichier n'ajoute aucune personne (clé : identifiant GEDCOM `@I1@` conservé dans `notes` ou colonne `external_id`) et renvoie un avertissement.
- [ ] **Step 2: Run** `npx vitest run src/lib/server/import` — FAIL.
- [ ] **Step 3: Implement** avec `read-gedcom` ; colonne `external_id` ajoutée à `persons` et `places` (nouvelle migration).
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: import démo et GEDCOM`

### Task 6: Fiches personne et lieu en lecture

**Files:**
- Create: `src/hooks.server.ts` (session), `src/routes/connexion/+page.server.ts`, `src/routes/connexion/+page.svelte`, `src/routes/+page.svelte` (accueil : liste des personnes et lieux + lien vers la maquette), `src/routes/personnes/[id]/+page.server.ts`, `src/routes/personnes/[id]/+page.svelte`, `src/routes/lieux/[id]/+page.server.ts`, `src/routes/lieux/[id]/+page.svelte`, `src/lib/ui/StatusBadge.svelte`, `src/lib/ui/tokens.css` (couleurs, typographie et espacements repris de `maquette/style.css`)
- Test: `tests/e2e/fiches.spec.ts`

**Interfaces:**
- Consumes: `canSee`, `formatFuzzyDate`, base remplie par `importDemo`. Sans `DATABASE_URL`, `client.ts` ouvre une base PGlite locale (`data/private/dev-db`) et y lance `importDemo` si elle est vide : c'est ce que voient le dev et l'e2e.
- Accès (en attendant les comptes de l'étape 3) : `/connexion` demande le code familial (variable `CANON_ACCESS_CODE`) ; bon code → cookie signé `canon_session` (HMAC avec `CANON_SESSION_SECRET`, rôle `lecteur`, 90 jours) ; toute page sauf `/connexion` et `/health` exige ce cookie.
- Produces: pages `/personnes/:id`, `/lieux/:id` ; `StatusBadge` (`status: Status`).

- [ ] **Step 1: Write the failing e2e test** (Playwright, base démo, session lecteur simulée par cookie de test)
  - `/personnes/andre` affiche « André », « 1730 », lien vers `/personnes/gabriel`, la source Chaix, la liste « Ce qu'on ne sait pas » ;
  - `/lieux/bongenoult` liste André et Henri avec leurs périodes ;
  - sans session, `/personnes/andre` redirige vers `/connexion` ;
  - le décès d'André affiche le badge « non vérifié ».
- [ ] **Step 2: Run** `npx playwright test tests/e2e/fiches.spec.ts` — FAIL.
- [ ] **Step 3: Implement** les pages en reprenant la mise en page des fiches de la maquette.
- [ ] **Step 4: Run** — PASS.
- [ ] **Step 5: Commit** `feat: fiches personne et lieu`

### Task 7: Dépôt de la famille et boîte de réception

**Files:**
- Create: `src/lib/server/depot/store.ts` (dossier `CANON_INBOX_DIR`, défaut `data/private/inbox`), `src/lib/server/depot/tus.ts` (serveur `@tus/server` + `@tus/file-store`, monté sur `/api/depot/fichiers` via `handleWeb` dans `hooks.server.ts`), `src/routes/api/depot/+server.ts`, `src/routes/deposer/+page.svelte`, `src/routes/api/inbox/+server.ts`, `src/routes/api/inbox/[id]/[fichier]/+server.ts`, `src/routes/api/inbox/[id]/traite/+server.ts`, `src/lib/ui/BoutonDeposer.svelte` (dans `src/routes/+layout.svelte`), `scripts/inbox.mjs`
- Modify: `maquette/index.html` (bouton « Déposer » dans l'en-tête, lien vers `/deposer`), `CLAUDE.md` (procédure « traite les dépôts »)
- Test: `src/lib/server/depot/depot.test.ts`, `tests/e2e/deposer.spec.ts`

**Interfaces:**
- Consumes: session de Task 6 (`locals.session`), `CANON_ADMIN_TOKEN` (jeton d'Oscar pour la boîte).
- Produces: `type Depot = { id: string; nom: string; note: string; fichiers: Array<{ uploadId: string; nomFichier: string; taille: number; type: string }>; lien?: { table: 'persons' | 'places' | 'events'; id: string }; recuLe: string; statut: 'nouveau' | 'telecharge' | 'traite' }` ; `creerDepot(input: Omit<Depot, 'id' | 'recuLe' | 'statut'>): Promise<Depot>` (écrit `<inbox>/<id>/depot.json`, déplace les fichiers tus finis dans `<inbox>/<id>/`) ; `listerDepots(statut?: Depot['statut']): Promise<Depot[]>` ; `marquer(id: string, statut: Depot['statut']): Promise<void>` ; CLI `node scripts/inbox.mjs pull` (télécharge les dépôts `nouveau` vers `data/private/inbox/<id>/`, les marque `telecharge`) et `node scripts/inbox.mjs done <id>`.

- [ ] **Step 1: Write the failing tests**
  - `creerDepot({ nom: '  Tante Marie ', note: 'Photo du mariage de 1952', fichiers: [] })` → `nom === 'Tante Marie'`, `statut === 'nouveau'`, `depot.json` présent ;
  - nom vide ou blanc → erreur `nom_requis` ; ni note ni fichier → erreur `depot_vide` ;
  - un fichier de 12 Mo envoyé en 3 morceaux de 4 Mo par `tus-js-client`, coupé après le 2e puis repris → un seul fichier final de 12 Mo, octets identiques (hachage SHA-256 égal) ;
  - `POST /api/depot` sans cookie de session → 401 ; `GET /api/inbox` sans `Authorization: Bearer <CANON_ADMIN_TOKEN>` → 401 ; `GET /api/inbox/<id>/..%2Fdepot.json` → 400 ;
  - e2e : bouton « Déposer » visible dans l'en-tête de `/` et de `/personnes/andre` ; dépôt d'une note + une image depuis `/deposer` → message « Merci, c'est bien arrivé » ; le nom saisi est prérempli à la visite suivante (stockage local) ; depuis une fiche, « Je sais quelque chose » ouvre `/deposer?lien=persons:andre`.
  - D1 : le bouton « Raconter à voix haute » enregistre avec `MediaRecorder` (arrêt manuel, durée affichée) et ajoute le son au dépôt comme un fichier `audio/webm` ;
  - D4 : sur `/personnes/andre`, chaque fait daté porte un lien « C'est faux ou incomplet ? » vers `/deposer?lien=events:<id>` ; le dépôt garde ce `lien`.
- [ ] **Step 2: Run** `npx vitest run src/lib/server/depot` puis `npx playwright test tests/e2e/deposer.spec.ts` — FAIL.
- [ ] **Step 3: Implement.** Aucune limite de taille par fichier (tus, morceaux de 8 Mo, reprise automatique) ; `BODY_SIZE_LIMIT=Infinity` pour adapter-node. Page `/deposer` pensée pour un aîné au téléphone : trois champs (nom, note, fichiers ou « Prendre une photo »), corps ≥ 18 px, une barre de progression par fichier, envoi qui continue si on change d'onglet. Jetons repris de `maquette/ui-tokens/`.
- [ ] **Step 4: Run** — PASS. Puis `node scripts/inbox.mjs pull` contre le serveur de dev → le dépôt de test arrive dans `data/private/inbox/`.
- [ ] **Step 5: Commit** `feat: dépôt de la famille et boîte de réception`

### Task 8: Déploiement Railway et garde-fou du repo public

**Files:**
- Create: volume Railway monté sur `/data` (`CANON_INBOX_DIR=/data/inbox`, base PGlite inutile en prod : Postgres Railway), `src/routes/maquette/[...path]/+server.ts` (sert les fichiers de `maquette/` derrière la session, `index.html` par défaut, types MIME corrects, refus de `..`), `Dockerfile` (Node 22, `npm i -g @anthropic-ai/claude-code` préinstallé pour l'étape 4), `railway.json`, `src/routes/health/+server.ts`, `scripts/check-public.mjs`, `.github/workflows/ci.yml`
- Test: `scripts/check-public.test.mjs`

**Interfaces:**
- Produces: `GET /health` → `200 {"ok":true,"db":true}` ; `node scripts/check-public.mjs` → code 1 si un fichier versionné est sous `data/private/` ou `uploads/`, ou contient une chaîne listée dans la variable `CANON_PRIVATE_NAMES` (séparée par des virgules, définie localement et en secret CI).

- [ ] **Step 1: Write the failing test** : fichier temporaire contenant un nom de la liste → code 1 ; repo propre → code 0.
- [ ] **Step 2: Run** `node --test scripts/check-public.test.mjs` — FAIL.
- [ ] **Step 3: Implement** le script, le brancher en CI (lint, vitest, check-public) et en hook pre-push.
- [ ] **Step 4: Run** test + `railway up` ; vérifier `railway deployment list` = `SUCCESS` puis `curl https://<domaine>/health`.
- [ ] **Step 5: Commit** `chore: déploiement et garde-fou public`

---

## Étapes suivantes (un plan chacune, écrit au début de l'étape)

2. **Arbre et carte-timeline** sur la base : composants repris de la maquette validée, branchés sur `positionsAt`.
3. **Comptes et dépôt** : invitations, lien magique (Resend), rôles, stockage objet privé, file de validation, dépôt mobile.
4. **Chat** : `claude -p --model sonnet` dans le conteneur avec `CLAUDE_CODE_OAUTH_TOKEN` (jeton `claude setup-token` d'Oscar), serveur MCP « archive » limité à chercher / lire / proposer / appliquer via `applyChange` (origine `chat`), bascule API si échec ou quota, cartes avant/après avec Annuler.
5. **Récits et bonus** : éditeur de récits, témoignage vocal transcrit, « Au même âge », « Ce jour-là », livre PDF, export GEDCOM 7.
