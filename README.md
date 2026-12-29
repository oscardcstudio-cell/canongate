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

## Mettre une autre famille

Le contenu vient de `maquette/data.js` (personnes, lieux, événements, objets, preuves de parenté, mêmes noms) et de `maquette/recits.js` (textes). Le nom de la famille est aussi écrit dans `maquette/index.html`, et ses armes dessinées dans `maquette/js/blason.js`. Les formes sont décrites dans [maquette/CONTRAT.md](maquette/CONTRAT.md). Les vivants, les photos et les objets privés passent par `scripts/import-prive.mjs`, jamais par le dépôt.

## Licence

Code sous licence MIT. Les textes, images, documents et recherches de la famille sont réservés. Portée exacte : [LICENSE](LICENSE).
