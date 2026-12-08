# Contrat de la maquette

Maquette statique, sans serveur applicatif : `index.html` charge `data.js`, puis `recits.js`, puis le code de l'interface. Tout s'ouvre via un simple serveur de fichiers.

## `data.js` → `window.CANON_DATA` (écrit à la main, ne pas modifier sans raison)

`sources`, `persons`, `places`, `residences`, `events`, `monde`, `documents`, `blason`. Voir le fichier : chaque objet porte un `statut` parmi `fait`, `deduction`, `non_verifie`, `legende`.

### `documents`

```js
{
  id: "d1", titre: "", type: "livre",          // livre, acte, registre, photo, blason, audio, lettre, document
  annee: 1910,                                 // ou null
  personnes: ["louis"], lieux: ["canecaude"],  // ids de persons et places
  depose_par: "Oscar",
  statut: "valide",                            // valide, a_valider, manquant (un document qu'on n'a pas encore)
  source: "chaix",                             // facultatif : clé de `sources`
  url: "https://…",                            // facultatif : page d'origine, ouverte dans un nouvel onglet
  fichier: "/documents/d1/fichier",            // facultatif : fichier servi par l'app (statut `valide` en base)
  mime: "application/pdf"                      // facultatif : type du fichier ; sinon déduit de `type`
}
```

Chaque document s'ouvre en `#/document/<id>`. L'aperçu suit cet ordre : `fichier` (image, PDF ou son), sinon `type: "blason"` (l'écu dessiné par `js/blason.js`), sinon `url` (carte vers la page d'origine), sinon `statut: "manquant"` (ce qu'on cherche, bouton « Je l'ai »). Aucun document inventé : ce qu'on n'a pas et qu'on ne cherche pas n'est pas listé.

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
      personnes: ["jean"], lieux: ["canecaude"], source: "chaix",
      reperes: [{ nom: "Norvège", lat: 61, lng: 8.5 }]          // facultatif : lieux nommés par le texte qui ne sont pas des lieux de la famille ;
                                                                // la carte les montre (nom seul) et les cadre avec les lieux de l'étape
      trajet: ["ecosse", "carcassonne"]                         // facultatif : le déplacement que raconte l'étape (trace du premier au second) ;
                                                                // sans lui, la trace part du premier lieu de l'étape précédente
    }]
  }],
  bios: { "<personId>": "" },                                  // 2 à 3 phrases par personne de data.js
  lieux: { "<placeId>": "" },                                  // 2 à 3 phrases par lieu de data.js
  lacunes: [{ titre: "", appel: "" }]                          // ce qu'on ne sait pas, appel à la famille
};
```

L'interface doit fonctionner même si `recits.js` est absent ou incomplet (repli sur `fonction` / `role` de `data.js`).

## Interface (fichiers de l'agent UI)

`index.html`, `style.css`, `app.js` (et `js/*.js` si découpé, dont `js/document.js` pour la page d'un document), `assets/`.
