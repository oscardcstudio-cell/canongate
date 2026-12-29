# Contrat de la maquette

Maquette statique, sans serveur applicatif : `index.html` charge `data.js`, puis `recits.js`, puis le code de l'interface. Tout s'ouvre via un simple serveur de fichiers.

## `data.js` → `window.CANON_DATA` (écrit à la main, ne pas modifier sans raison)

`sources`, `persons`, `places`, `residences`, `events`, `monde`, `documents`, `objets`, `preuves`, `homonymes`, `blason`. Voir le fichier : chaque objet porte un `statut` parmi `fait`, `deduction`, `non_verifie`, `legende`.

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
  mime: "application/pdf",                     // facultatif : type du fichier ; sinon déduit de `type`
  objets: ["cachet_andre"],                    // facultatif : ids de `objets`
  legende: "", quand: "vers 1950",             // facultatif, pour une photo : ce qu'on en dit, date en toutes lettres
  principale: "andre", l: 1200, h: 900         // facultatif, pour une photo : la fiche dont elle est le portrait ; taille de l'image
}
```

Chaque document s'ouvre en `#/document/<id>`. L'aperçu suit cet ordre : `fichier` (image, PDF ou son), sinon `type: "blason"` (l'écu dessiné par `js/blason.js`), sinon `url` (carte vers la page d'origine), sinon `statut: "manquant"` (ce qu'on cherche, bouton « Je l'ai »). Aucun document inventé : ce qu'on n'a pas et qu'on ne cherche pas n'est pas listé.

### Photos

Une photo est un document `type: "photo"` avec un `fichier`. Elle s'affiche seule partout où elle est rattachée : en tête de la fiche de la personne (celle où l'on voit le moins de monde, ou `principale`), en grand sur le lieu, sur la fiche de l'objet, dans la bande de l'accueil. Le dépôt n'en porte aucune : elles arrivent par `photos` dans `data/private/famille.json` (`scripts/import-prive.mjs`), qui efface lieu de prise de vue, date et appareil. `retiree: true` enlève la fiche et le fichier.

```json
{ "id": "marie-jardin", "titre": "Marie au jardin", "fichier": "photos/marie-jardin.jpg", "annee": 1925,
  "legende": "", "ajoutee_par": "Louise", "personnes": ["marie"], "lieux": [], "objets": [] }
```

### `objets`

Un objet de famille : `#/objets` (la liste) et `#/objet/<id>`. Il apparaît aussi sur les fiches des personnes et des lieux qu'il cite. Rien ne s'affiche sur l'accueil tant que la liste est vide.

```js
{
  id: "cachet_andre", nom: "", type: "Cachet",  // type : un mot, affiché tel quel
  periode: "XVIIIe siècle", accroche: "",       // une phrase, sur la carte et en tête de fiche
  description: "", matiere: "", dimensions: "", ouIlEst: "",   // facultatifs : une ligne chacun
  histoire: "",
  personnes: ["andre"], lieux: [],
  parcours: [                                    // de main en main, dans l'ordre
    { quand: "1801", personne: "henri", texte: "", statut: "deduction", source: "mahul3" }
  ],                                             // `personne` (id), sinon `nom` (texte libre), sinon `lieu` (id)
  suite: "On ne sait pas qui l'a eu après.",     // facultatif : dernière étape, ouverte
  inconnus: [""],
  dessin: "cachet",                              // facultatif : clé de `CG.dessins` (js/blason.js), à défaut de photo
  dessinLegende: "", photoAppel: "",             // facultatifs
  statut: "fait", sources: ["mahul3"]
}
```

Image : la photo rattachée (`objets` du document), sinon le `dessin`, sinon l'appel à photo. Un objet qui touche un vivant va dans `objets` de `data/private/famille.json`, même forme.

### `preuves`

`{ "<personId>": { source: "chaix", texte: "" } }` : la source qui nomme les parents et ce qu'elle dit. Affiché sur la fiche sous « Pourquoi c'est bien lui » (ou « elle »). Rien pour un lien sans source : l'absence ne s'affiche pas.

### `homonymes`

Ceux qui portent le même nom ou le même titre sans lien établi, hors de l'arbre (`#/homonymes`, annoncé en bas des Documents) : `{ id, nom, periode, raison, membres?: [{ annee, nom, quoi, statut? }], comparaison?: [{ quoi, trouve, famille, ok }], sources }`.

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

`index.html`, `style.css`, `app.js` (et `js/*.js` si découpé, dont `js/document.js` pour la page d'un document), `assets/`.
