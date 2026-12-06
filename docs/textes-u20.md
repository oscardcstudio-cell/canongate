# U20 : textes d'interface sans Oscar

Défaut U20 de `docs/audit-ux-2026-12-06.md` : Oscar est la figure récurrente du site. Inventaire des chaînes d'interface qui le nomment (`maquette/js/*.js`, `maquette/index.html`, `src/routes/deposer/*.svelte`), avec la réécriture. `recits.js` et `data.js` exclus (faits). Guide suivi : `CLAUDE.md` du repo (la famille au centre, pas « archive », lecteurs dont des aînés, phrases à sujet et verbe, oral simple).

`maquette/index.html` : aucune occurrence.

Principe de réécriture : le site accueille, lit et range, sans dire qui. Quand il faut un sujet, c'est « on » (la famille qui tient le site) ou la chose elle-même (le fichier, le document). Le sens garde les deux choses que la personne doit savoir : son dépôt est bien arrivé, et rien n'est publié avant relecture.

## Chaînes à réécrire (5)

| # | fichier:ligne | texte actuel exact | texte proposé |
|---|---|---|---|
| 1 | `maquette/js/archives.js:167` | `Tout arrive à Oscar, qui le range avec le reste.` | `Ce que vous déposez est lu, puis rangé avec le reste des documents.` |
| 2 | `maquette/js/document.js:83` | `Le fichier est chez Oscar. Il s’affichera ici une fois rangé.` | `Le fichier est bien arrivé. Il s’affichera ici dès qu’il sera rangé.` |
| 3 | `maquette/js/chat-vrai.js:519` | `Bien reçu : Oscar le lira.` | `Bien reçu : on le lira.` |
| 4 | `maquette/js/chat-vrai.js:636` (1re moitié, affichée seulement si des fichiers ont été envoyés) | `Vos documents sont bien arrivés : Oscar les lira. ` | `Vos documents sont bien arrivés : on les lira. ` |
| 5 | `maquette/js/chat-vrai.js:636` (2e moitié, même chaîne) | `En attendant, vous pouvez déposer ce que vous savez, Oscar le range.` | `En attendant, vous pouvez déposer ce que vous savez : on le range avec le reste.` |
| 6 | `src/routes/deposer/+page.svelte:241` | `Oscar le lira et le rangera. Rien n’est publié sans lui.` | `On le lira et on le rangera. Rien n’est publié avant d’avoir été relu.` |

(Le tableau compte 6 lignes parce que la chaîne 636 porte deux phrases à Oscar : 5 chaînes de code, 6 occurrences réécrites.)

## Colonne « Déposé par »

Deux endroits affichent `depose_par` : la dernière cellule de la table (`maquette/js/archives.js:53`) et la ligne « Déposé par » de la fiche document (`maquette/js/document.js:98`). Aujourd'hui `data.js` met `depose_par: "Oscar"` sur 6 documents qui ont en réalité été trouvés par la recherche (Chaix, Wikipédia, TourMaG…, tous avec un champ `source`), donc le site dit « Oscar » là où il devrait dire la source.

Règle d'affichage proposée :

1. Le nom s'affiche seulement si une personne de la famille a déposé le document (prénom saisi au dépôt : Emmanuel, Thibault, « Vous, aujourd’hui » pour le dépôt en cours). Il s'affiche tel quel, sans « par ».
2. Un document trouvé par la recherche n'a pas de déposant : cellule vide, ligne « Déposé par » absente de la fiche. Sa provenance est déjà dite par la ligne « Source » de la fiche.
3. Les marqueurs « à déposer » (documents manquants) ne s'affichent jamais comme un déposant : la cellule porte le bouton « Je l’ai », la ligne « Déposé par » reste absente (déjà le cas avec `statut !== 'manquant'`).
4. Pour appliquer la règle sans nom codé en dur : retirer `depose_par` des 6 documents `data.js` concernés (d1, d3, d5, d7, d8, d12 : ceux qui portent `depose_par: "Oscar"`). Si Oscar dépose un jour lui-même un fichier par le formulaire, son nom saisi s'affichera comme celui de tout le monde, c'est la règle 1.

Libellés :

| fichier:ligne | texte actuel exact | texte proposé |
|---|---|---|
| `maquette/js/archives.js:172` (en-tête, dernière colonne, lu seulement par lecteur d'écran) | `<span class="ui-sr">Action</span>` | `<span class="ui-sr">Déposé par, ou action</span>` |
| `maquette/js/archives.js:~71` (cellule de la dernière colonne, vue téléphone où `data-label` s'affiche) | `<td data-label="">` | `<td data-label="' + (d.depose_par ? 'Déposé par' : '') + '">` (étiquette seulement quand un nom est écrit) |
| `maquette/js/archives.js:53` (code) | `: (d.statut === 'a_valider' ? '<span class="ui-meta">' + CG.esc(d.depose_par \|\| '') + '</span>' : '<span class="ui-meta">' + CG.esc(d.depose_par \|\| '') + '</span>');` | `: (d.depose_par ? '<span class="ui-meta">' + CG.esc(d.depose_par) + '</span>' : '');` (les deux branches du ternaire étaient identiques, et la cellule ne contient rien quand il n'y a pas de nom) |
| `maquette/js/document.js:98` | `ligne('Déposé par', CG.esc(d.depose_par))` | libellé inchangé, « Déposé par » ; la ligne n'existe déjà que si `depose_par` est rempli, donc elle disparaît des 6 documents une fois `data.js` corrigé |
| `maquette/js/archives.js:93` et `:101` | `'Vous, aujourd’hui'` | inchangé (c'est la personne qui dépose, pas Oscar) |

## Hors périmètre, repéré

- Commentaires de code (pas d'interface, pas à toucher pour U20) : `maquette/js/chat-vrai.js:348` (« la boîte d'Oscar ») et `:504` (« Oscar le lit »). Peuvent rester ou devenir « la boîte des dépôts » / « les dépôts sont lus » si on veut un repo cohérent.
- `src/hooks.server.ts`, `src/lib/domain/visibility.ts`, `src/lib/server/chat/*` contiennent « Oscar » (grep `src` complet) : non lus ici, hors périmètre demandé ; à vérifier s'ils produisent du texte que la famille voit (par exemple les réponses du chat).
- Aucun de ces textes n'est passé par `meta-redacteur` : proposition de travail, à relire par lui avant intégration si Oscar le veut.
