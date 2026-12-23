# Méthode de recherche

Comment on cherche l'histoire de la famille de Canongettes de Canecaude. Méthode reprise du kit de recherche familiale d'Enguerrand (`Engue75/grove-tullaghanbrogue`, dossier `kit-recherche-familiale/`) : on n'a repris que la méthode et l'outil `scripts/archive.py`, aucune donnée de sa famille. Adaptée aux règles de ce projet.

## Les statuts

| Statut | Sens |
|---|---|
| **[FAIT]** | Vu dans la source : lien vers la page exacte et citation. Pour un imprimé numérisé, **relu sur l'image de la page**, pas seulement sur l'OCR |
| **[FAIT, mémoire de la famille]** | Ce que la famille dit (origine Canongate, André chez Havas, parentés) : un fait, écrit comme tel (`#famille-dit-vrai` du CLAUDE.md). Chercher le document qui le montre reste notre travail |
| **[NON VÉRIFIÉ]** | Vu dans une source secondaire, un résumé, un arbre en ligne, ou en OCR seulement |
| **[DÉDUCTION]** | Notre raisonnement, sans source directe |
| **[FAIT NÉGATIF]** | Cherché et absent : dire où, sur quelle période, avec quels mots, et la qualité de l'OCR. Un résultat vide évite de chercher deux fois. Une source non balayée n'est pas un fait négatif |

Une déduction ne devient jamais un fait par répétition. Une déduction fausse se corrige partout (research/, `maquette/data.js`, récits, base) et s'écrit dans le journal.

## Le cycle

1. **Une question précise** (« qui a acheté Villardonnel en 1785, et pourquoi ? »), pas « tout sur la famille ».
2. **Inventaire des sources** : quelles archives couvrent ce lieu à cette époque, ce qui est numérisé, détruit, bloqué. Agent `catalogues-archives`.
3. **Recherche en parallèle**, un agent `chercheur-sources` par famille de sources (registres, notaires, imprimés anciens, armée, presse), chacun dans son fichier `research/agents/AAAA-MM-JJ-<sujet>.md`.
4. **Vérification** sur l'image de la page : agent `verificateur`, puis relecture par l'agent principal avant d'écrire dans `research/` ou sur le site.
5. **Écriture** : chaque fait daté porte aussi son contexte historique sourcé (ce qui se passe à la même date : règne, guerre, révolution, événement local), pour situer le moment plus tard dans le récit. Fichier de recherche du sujet, entrée dans `research/journal.md`, puis le site (passe par `applyChange` ou la démo, jamais une donnée de vivant dans le repo).
6. **Demandes** : ce qui n'est pas en ligne → demande de copie (`research/modeles/demande-de-copie.md`), rédigée par Claude, envoyée par Oscar.
7. **Approfondir** : quand une vague semble finie, l'agent `fouilleur` creuse un chantier (une période, une question) au-delà du nom : il lit autour de chaque mention, suit le réseau des proches (témoins, parrains, alliés, adversaires en justice), remonte les notes des historiens, lit le camp d'en face (procès, fisc, listes d'émigrés) et fait parler les silences. Il tient le carnet `research/fouille/` :
   - `COUVERTURE.md` : chaque source et son **niveau de lecture** : nom (recherche plein texte), contexte (pages ou mois autour), intégral (tout lu) ;
   - `RESEAU.md` : les proches à suivre, avec la source où ils apparaissent ;
   - `NOTES-A-REMONTER.md` : les références citées par les historiens et les courriers d'archives, avec leur état.
   Règle du rebond : chaque trouvaille donne au moins une piste nouvelle (un proche, une note, une cote, une forme du nom).

## Pièges

- **OCR** : il se trompe sur les noms et les chiffres (ſ lu f, u/n, rn/m). « Canongètes » sort aussi en « Gannegaude », « Cansecaude », « Guxac » pour Cuxac. Toute citation [FAIT] relue sur l'image : `python scripts/archive.py page ID N`.
- **Graphies du nom** à chercher toutes : Canongettes, Canongètes, Canongétes, Canongêtes, Canongetes, Canongette, Canecaude, Cannecaude, Gannegaude (OCR), Conecaude, Canongate, Cannongate, Cannongaite, Cannogait. Vues aussi dans les sources : Canonguette (Flavigny, *Coblentz* ; état de la compagnie écossaise, 1791), Canne-Caude (Mailhol), Canongète (La Roque ; 1841-1877), Canougete (index Geneanet), Cansecaude (OCR), Canongetes (*Gallia christiana*, 1582 ; inventaire de l'Aude, 1611), Cannecaude (1789 ; fief de l'évêque), « de Canecaude » seul (Châtelet, Warluis), Canegaude et Canobguette (OCR), Ganongettes et Ganecaude (OCR de l'inventaire de l'Aude). Formes anciennes du lieu : Canacauda (1348), Canacalida (1269), Canacalda (1544).
- **Lieux-surnoms** des branches, à chercher comme le nom : « de Cumiès » (Louis-Jacob ; Cumiès est une ferme du territoire de Canecaude, commune de Villardonnel, Sabarthès p. 114 ; « Fon-de-Cumiers », 1775-1778 ; ne pas confondre avec le Cumiès du Lauragais), « de Villaudran » (Jean-Pierre-Hyacinthe ; « André des Canongettes de Villaudran », 1759), « de Canecaude », « de Bongenoult ». Autres lieux de la famille : Labonde (maison de Pierre, 1686), La Galiberne et Gleizes (métairies de Canecaude), Orsimont (ferme achetée en 1791). Prénom d'André chez Troussures : « Tanneguy ». Attention : les Reich de Penautier sont aussi dits « seigneurs de Canecaude » (1670, 1736). Une nouvelle forme ou un nouveau surnom trouvé s'ajoute ici.
- **Homonymes** : le même nom, même avec la bonne année, ne suffit jamais à rattacher quelqu'un à l'arbre ; il faut une pièce qui nomme le lien (parents, conjoint, enfant déjà établis). Sinon la personne reste hors de l'arbre, « à confirmer » ; une contradiction (autres parents, autre conjoint, deux endroits à la même date) l'écarte, avec la raison notée. Chercher aussi le rival : les autres porteurs du nom au même endroit et à la même époque. Un arbre en ligne est une piste, pas une preuve. Vérifier lieu, métier, proches. Ex. : les Sézille-Canongettes de Noyon (XIXe) sont-ils liés ? À établir, pas à supposer.
- **Dates** : calendrier républicain 1793-1805 ; en Écosse l'année commence le 25 mars jusqu'en 1600 (Angleterre 1752) ; âges au décès approximatifs.
- **Lieux** : noter nom ancien et nom actuel (Canecaude → Villardonnel ; Cuxac → Cuxac-Cabardès ?).
- **Compter** : quand Oscar envoie des captures, toutes les lire, et vérifier que le total correspond au nombre de résultats affiché par le site.

## Ce qui n'est pas une source

Une réponse d'IA, un résumé de moteur, un arbre en ligne sans acte (Geneanet, man8rove, WikiTree), une compilation sans sources : pistes [NON VÉRIFIÉ], remonter à l'acte. Les sites générés (lamaisondechloe.fr…) sont écartés.

## Sites bloqués

Ne jamais contourner un CAPTCHA, un défi anti-robot, une connexion ou un paywall. Préparer le lien exact (recherche déjà dans l'adresse), Oscar l'ouvre et envoie des captures ; on note « lu par Oscar dans son navigateur le … ». Au premier HTTP 429, arrêter ce site pour la journée. Chercher l'API JSON d'un site en JavaScript avant de conclure qu'il est fermé. Liste testée : `research/SOURCES-ET-API.md`.

## Agents

- `model` explicite : `sonnet` pour chercher et lire, `haiku` pour un relevé.
- Aucune commande git dans leurs consignes ; ils n'écrivent que dans leur fichier `research/agents/`.
- Leur rapport est une piste : chaque [FAIT] important se rouvre avant d'entrer dans le dossier. Un agent qui « confirme » l'hypothèse qu'on lui a soufflée est suspect.

## Le journal (lu avant toute recherche)

`research/journal.md` : une entrée datée par découverte, correction, nouveau document ou piste, **y compris les recherches vides** (où, quand, avec quels mots).
