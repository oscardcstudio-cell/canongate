# Contrat de la maquette

Maquette statique, sans serveur applicatif : `index.html` charge `data.js`, puis `recits.js`, puis le code de l'interface. Tout s'ouvre via un simple serveur de fichiers.

## `data.js` → `window.CANON_DATA` (écrit à la main, ne pas modifier sans raison)

`sources`, `persons`, `places`, `residences`, `events`, `monde`, `documents`, `blason`. Voir le fichier : chaque objet porte un `statut` parmi `fait`, `deduction`, `non_verifie`, `legende`.

## `recits.js` → `window.CANON_RECITS` (écrit par le rédacteur)

```js
window.CANON_RECITS = {
  accueil: { titre: "", sousTitre: "", intro: "" },          // intro ≤ 60 mots
  recits: [{
    id: "", numero: 1, titre: "", periode: "1643 – 1676",
    accroche: "",                                              // ≤ 25 mots
    pourquoi: "",                                              // 1 phrase : pourquoi ce moment compte
    sections: [{
      texte: "",                                               // 40 à 90 mots
      annee: 1676,
      camera: { lat: 43.32, lng: 2.33, zoom: 11 },
      personnes: ["jean"], lieux: ["canecaude"], source: "chaix"
    }]
  }],
  bios: { "<personId>": "" },                                  // 2 à 3 phrases par personne de data.js
  lieux: { "<placeId>": "" },                                  // 2 à 3 phrases par lieu de data.js
  lacunes: [{ titre: "", appel: "" }]                          // ce qu'on ne sait pas, appel à la famille
};
```

L'interface doit fonctionner même si `recits.js` est absent ou incomplet (repli sur `fonction` / `role` de `data.js`).

## Interface (fichiers de l'agent UI)

`index.html`, `style.css`, `app.js` (et `js/*.js` si découpé), `assets/`.
