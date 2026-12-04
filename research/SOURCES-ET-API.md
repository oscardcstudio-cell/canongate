# Sources et API

Où chercher et comment, pour la France (Aude, Oise, Paris) et l'Écosse. Accès testés depuis une session cloud par le kit d'Enguerrand (date indiquée) ou par nous. Les sites changent : retester en cas de doute et corriger ce fichier. Les sources de la famille elle-même vivent dans `famille-sources.md`, `ecosse-sources.md`, `xxe-siecle-sources.md`.

Accès : **OK** = Claude lit directement · **Navigateur** = Oscar ouvre et envoie des captures · **Non testé**.

## Bibliothèques numériques et catalogues

| Source | Ce qu'on y trouve | Comment | Accès |
|---|---|---|---|
| **Internet Archive** | Dictionnaires de familles, armoriaux, cartulaires, annuaires de la noblesse | `scripts/archive.py` (ci-dessous) | OK (testé ici le 2026-12-04). Livres « en prêt » : texte refusé |
| **Open Library, search inside** | Un mot dans le texte de tous les livres numérisés | `python scripts/archive.py partout "Canongètes"` | OK (2026-12-04). Meilleur premier coup de filet pour un nom rare |
| **Google Books** | Livres anciens, recherche dans le livre | `https://books.google.com/books?id=ID&q=TERME` | Navigateur (CAPTCHA). ID finissant par `ACAAJ` = sans scan |
| **Gallica** (BnF) | Livres, presse, Mahul tome III probable | `https://gallica.bnf.fr/services/engine/search/sru?operation=searchRetrieve&query=(gallica all "TERME")` | Navigateur (403 depuis le cloud) |
| **Catalogue BnF** | Qui a publié quoi | `https://catalogue.bnf.fr/rechercher.do?motRecherche=TERMES` | OK (kit, 2026-11-18) |
| **SUDOC / WorldCat** | Quelle bibliothèque a le livre | sudoc.abes.fr / search.worldcat.org | Navigateur / Non testé |
| **Persée** | Revues savantes (Mémoires de la Société des arts et sciences de Carcassonne…) | `https://www.persee.fr/search?q=TERME` | OK (kit) |
| **HathiTrust** | Livres des bibliothèques américaines | `https://catalog.hathitrust.org/api/volumes/brief/oclc/N.json` | Catalogue OK, plein texte Navigateur |
| **Wikimedia Commons** | Gravures, cartes, blasons libres | `https://commons.wikimedia.org/w/api.php?action=query&list=search&srsearch=…&format=json` | OK, ralentir si 429 |
| **Wayback Machine** | Sites disparus (villardonnel.com) | `https://web.archive.org/web/2014*/ADRESSE*` | Lent ; au premier 429, arrêter |

## France

| Source | Ce qu'on y trouve | Comment | Accès |
|---|---|---|---|
| **AD de l'Aude** | Registres de Villardonnel, Cuxac, Carcassonne ; notaires ; papiers Mahul ; vente de 1785 | archivesdepartementales.aude.fr | Non testé. Visionneuses mieux lues en captures |
| **AD de l'Oise** | Beauvais (mariage 1772), Allonne, cadastre de Bongenoult, matricules militaires | archives.oise.fr | Non testé |
| **FranceArchives** | Inventaires de toutes les archives, avec cotes | `https://francearchives.gouv.fr/fr/search?q=TERME` | Navigateur |
| **Archives nationales (SIV)** | Minutier central des notaires de Paris, titres de noblesse | `https://www.siv.archives-nationales.culture.gouv.fr/siv/` | OK avec User-Agent de navigateur |
| **Léonore** | Légion d'honneur (décédés avant 1977) | leonore.archives-nationales.culture.gouv.fr | Application JS, API non testée |
| **SHD Vincennes** | Officiers d'Ancien Régime (Royal-Roussillon, gardes du corps), série Yb | servicehistorique.sga.defense.gouv.fr | OK pour le site ; pièces → demande de copie |
| **Mémoire des hommes** | Morts pour la France, registres militaires | memoiredeshommes.sga.defense.gouv.fr | Navigateur |
| **Geneanet / FamilySearch** | Arbres, relevés, scans | — | Navigateur (403 / compte). Pistes [NON VÉRIFIÉ] |
| **RetroNews** | Presse ancienne (faire-part 1860, 1883, 1899) | retronews.fr | Non testé, en partie payant |

## Écosse

| Source | Ce qu'on y trouve | Comment | Accès |
|---|---|---|---|
| **ScotlandsPeople** | Registres paroissiaux (OPR) d'avant 1855, dont le Canongate | scotlandspeople.gov.uk | Navigateur, compte et crédits payants |
| **National Records of Scotland, catalogue** | Archives du bourg du Canongate, abbaye de Holyrood | catalogue.nrscotland.gov.uk | Non testé |
| **Edinburgh City Archives** | Rôles de bourgeois du Canongate | edinburgh.gov.uk (City Archives) | Non testé ; sur demande |
| **Scottish Record Society** (archive.org) | Registres imprimés : mariages Holyrood/Canongate 1564-1800 | `python scripts/archive.py cherche 'title:(canongate)'` | OK |
| **Dictionary of the Older Scottish Tongue** | Formes anciennes du mot Canongate | dsl.ac.uk | OK |

## scripts/archive.py, pas à pas

```bash
python scripts/archive.py cherche 'title:(cartulaire carcassonne)'   # livres et identifiants
python scripts/archive.py infos IDENTIFIANT                          # accès libre ou prêt
python scripts/archive.py dedans IDENTIFIANT "Canongètes"            # chaque passage + vue nN
python scripts/archive.py page IDENTIFIANT 363 page.jpg              # image de la vue, à relire
python scripts/archive.py texte IDENTIFIANT data/private/telechargements/ID.txt
python scripts/archive.py partout "Canongettes"                      # tous les livres (Open Library)
```

Sous Windows : `PYTHONIOENCODING=utf-8` si les accents sortent mal. Lancer `dedans` pour chaque graphie (liste dans `METHODE.md`). Les gros téléchargements vont dans `data/private/telechargements/` (non versionné).
