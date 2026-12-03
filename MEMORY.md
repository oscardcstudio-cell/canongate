# MEMORY — canongate

Décisions structurelles, gotchas et sessions. Lire avant toute nouvelle session.

## Index fichiers structurants

<!-- Lister les fichiers clés du projet et leur rôle -->

## Décisions structurelles

- 2026-12-03 : chat = CLI Claude Code sur l'abonnement d'Oscar, côté serveur en ligne (choix d'Oscar), bascule API si échec.
- 2026-12-03 : maquette sur `packages/ui-tokens` (demande d'Oscar), statuts des faits par la forme.
- 2026-12-03 : la controverse ANF (radiation, « roturiers ») n'est reprise nulle part dans le repo public.

## Gotchas

- MapLibre : l'événement `idle` ne vient pas tant qu'une animation tourne ; l'attente de chargement se retire aussi sur `areTilesLoaded()` + délai max (`maquette/js/mapkit.js`).
- Le panneau navigateur caché fige le rendu WebGL : vérifier la carte avec Playwright (`channel='chrome'`), pas avec une capture du panneau caché.

## Sessions

<!-- Résumé des sessions de travail significatives -->
