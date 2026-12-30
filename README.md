# canongate

Le site de la famille de Canongettes de Canecaude : arbre interactif, carte et frise des déplacements, fiches des personnes, des lieux et des objets, photos, récits, dépôt de documents par la famille, et un chat pour enrichir l'histoire.

Le code est public. Les données de la famille (documents, informations sur les personnes vivantes) ne sont jamais versionnées ici : elles vivent dans un stockage privé.

## Lancer chez soi

Node 24. Sans autre réglage, l'application crée sa base locale et la remplit avec `maquette/data.js`.

```bash
npm install
npx vite dev        # http://localhost:5173/maquette/
npm run check && npm test
```

Après un `git pull` : `npm install`, puis relancer. Les migrations de la base passent seules au démarrage.

## Lancer la recherche

Le bouton « Chercher toute la famille » part de l'arbre et cherche sur le web. Il ajoute aux fiches les morts et les faits qu'une page nomme, avec leur source, marqués « non vérifié ». Un bouton retire tous les ajouts d'une recherche. Il faut un compte Claude : jeton d'abonnement (`claude setup-token`) ou clé API.

```bash
CLAUDE_CODE_OAUTH_TOKEN=... npx vite dev     # ou ANTHROPIC_API_KEY=...
```

| Variable | Effet |
|---|---|
| `CANON_RECHERCHE_MAX_USD` | dollars par recherche (défaut 1) |
| `CANON_CHAT_MAX_USD_JOUR` | dollars par jour, chat et recherche ensemble (défaut 2) |
| `CANON_RECHERCHE_OFF=1` | met la recherche en pause |
| `CANON_CHAT_FAUX=1` | fausse recherche et faux chat, pour essayer sans clé |

## Mettre une autre famille

Le contenu vient de `maquette/data.js` (personnes, lieux, événements, objets, preuves de parenté, mêmes noms) et de `maquette/recits.js` (textes). Le nom de la famille est aussi écrit dans `maquette/index.html`, et ses armes dessinées dans `maquette/js/blason.js`. Les formes sont décrites dans [maquette/CONTRAT.md](maquette/CONTRAT.md). Les vivants, les photos et les objets privés passent par `scripts/import-prive.mjs`, jamais par le dépôt.

## Licence

Code sous licence MIT. Les textes, images, documents et recherches de la famille sont réservés. Portée exacte : [LICENSE](LICENSE).
