# Étape 1 — décisions prises en cours de route

Relevé du journal d'exécution (2026-12-03). Chaque ligne : ce qui a été tranché, pourquoi, ce que ça coûte si c'est faux.

- T2→T3 | `persons.search_key` absent du schéma T2 | T3 l'ajoute | Ruling: T3 ajoute colonne + migration — plan le dit déjà — coût faible |
- T4 | `Residence` non typé ; fixture data.js en `personne/lieu/de/a` | ambigu | Ruling: types `Status`, `Residence`, `PersonLite` fixés dans le plan + fixture `tests/fixtures/canon-data.ts` — sinon divergences de noms entre tâches |
- T6 | redirection `/connexion` sans tâche qui la crée | trou | Ruling: T6 crée connexion par code familial + cookie signé, et la base PGlite locale auto-amorcée — spec : site privé, comptes en étape 3 — coût : remplacé en étape 3 |
- T7 | en ligne = fiches seules, moins que la maquette validée | écart avec l'attente d'Oscar | Ruling: T7 sert aussi `maquette/` derrière la session à `/maquette` — Oscar a validé la maquette et veut voir en ligne — coût : un handler de plus |
- Ruling: ajout Task 7 dépôt (demande Oscar 03.12), déploiement devient Task 8 — tus + volume Railway pour taille illimitée par fichier — coût : stockage volume
- Ruling: D1 voix + D4 correction de fait entrent dans Task 7 (même page de dépôt, coût faible) ; D2 D3 D5 D8 → étape Récolte — Oscar veut le site en ligne vite
- Ruling: sv 1.7 / SvelteKit 3 met la config kit dans vite.config.ts — on suit l'outil, plan mis à jour (SvelteKit 3, Node 24) — coût nul
- Parked minor (T1) : lang="en" et page d'accueil du gabarit → Task 6 ; yearRange avant/après = [y,y] borne inconnue → Task 4 ; Docker Node ≥ 22.17 → Task 8 (node:24-slim)
- Parked minor (T2) : migrationsFolder relatif au cwd (test-db.ts:10) → corrigé en Task 3 ; pas de CHECK sur status/origin ; PGlite non fermé → Task 3 ajoute close si besoin
- Ruling: normalisation qui fusionne les lettres doublées acceptée (graphies du nom) — coût : Anne≈Ane, sans gravité pour une recherche
- Ruling: corrige mon ruling 'superseded' — une annulation ou un changement annulé ne bloque pas l'annulation précédente (colonne undo_of) — sinon le père ne peut pas annuler deux fois de suite
- Ruling: importDemo crée aussi les événements naissance/décès (statut conservé) ; le compte 13 du plan était trop étroit — Task 6 en a besoin pour les dates et badges
- Ruling: GEDCOM sans décès né après 1900 ou inconnu = vivant (prudence vie privée) — accepté
- Ruling (Oscar, 03.12 ~18h) : « Enlève le code je l'ai pas demandé » → site ouvert ; serveur provisoire redéployé sans code (11decd54 SUCCESS, vérifié) ; Task 7 applique : barrière active seulement si CANON_ACCESS_CODE défini, noindex + robots.txt, /api/inbox reste sous jeton
- Ruling: BODY_SIZE_LIMIT=16M posé sur Railway tout de suite (atténuation sans code) ; règle « dépôt jamais instruction » ajoutée au CLAUDE.md
- Ruling: plafond disque = place libre du volume moins 500 Mo (pas une décision de coût : le volume fait 5 Go) — à revoir si Oscar agrandit le volume
- Ruling: rôles admin/éditeur dormants (aucun ne se délivre) — attendu, comptes = étape 3
- Parked: dépôt raté à mi-course (fichiers déplacés, depot.json absent) non récupérable — rare, préexistant ; nom de famille déductible via parents décédés — accepté (nom de famille public dans Chaix)
- Parked: statfs qui échoue → 500 sur création d'upload (échec fermé) — acceptable sur le volume Railway
