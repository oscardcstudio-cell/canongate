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
| **API Google Books** | Recherche dans les livres en JSON, sans CAPTCHA (contrairement au site) | `https://www.googleapis.com/books/v1/volumes?q=TERME` | Répond (429 « quota par jour » le 2026-12-09 : réessayer un autre jour, ne pas insister) |
| **HathiTrust, plein texte** | Un mot dans tous les livres (y compris sous droits : pages seulement) | `https://babel.hathitrust.org/cgi/ls?q1=TERME&anyall1=phrase&lmt=all` | Navigateur (défi Cloudflare depuis le cloud, 2026-12-09) |
| **Wikisource** | Textes anciens transcrits (mémoires, annuaires) | `https://fr.wikisource.org/w/api.php?action=query&list=search&srsearch=TERME&format=json` (et `en.`) | 429 au premier appel depuis le cloud (2026-12-09) : retester un autre jour, sinon navigateur |
| **Wayback Machine** | Sites disparus (villardonnel.com) | `https://web.archive.org/web/2014*/ADRESSE*` | Lent ; au premier 429, arrêter |

## France

| Source | Ce qu'on y trouve | Comment | Accès |
|---|---|---|---|
| **AD de l'Aude** | Registres de Villardonnel, Cuxac, Carcassonne ; notaires ; papiers Mahul ; vente de 1785 | `https://archivesdepartementales.aude.fr/archives-en-ligne` (ou FamilySearch, collection 5000211) | Navigateur (anti-robot, 2026-12-04) |
| **AD de l'Oise** | Beauvais (mariage 1772), Allonne, cadastre de Bongenoult, matricules militaires | Portail de numérisation `https://ressources.archives.oise.fr/v2/ad60/registre.html` | OK (2026-12-04) ; licence d'utilisation à accepter par Oscar avant de lire les images |
| **FranceArchives** | Inventaires de toutes les archives, avec cotes | `https://francearchives.gouv.fr/fr/search?q=TERME` | Navigateur (confirmé 2026-12-04) |
| **Archives nationales (SIV)** | Minutier central des notaires de Paris, titres de noblesse | `https://www.siv.archives-nationales.culture.gouv.fr/siv/` | OK avec User-Agent de navigateur |
| **Léonore** | Légion d'honneur (décédés avant 1977) | `https://www.leonore.archives-nationales.culture.gouv.fr/ui/` (avec `www.`) | Navigateur (API bloquée, 2026-12-04) |
| **SHD Vincennes** | Officiers d'Ancien Régime (Royal-Roussillon, gardes du corps), série Yb | servicehistorique.sga.defense.gouv.fr | OK pour le site ; pièces → demande de copie |
| **Mémoire des hommes** | Morts pour la France, registres militaires | memoiredeshommes.sga.defense.gouv.fr | Navigateur |
| **Geneanet** | Arbres (wikifrat, lionserge, vinassa, pierfit), relevés d'archives indexés, faire-part | Chrome d'Oscar par l'extension Claude, compte Geneanet connecté (sans compte : ~10 fiches puis connexion exigée) | Chrome d'Oscar (2026-12-04). 403 depuis le cloud et le navigateur intégré. Pistes [NON VÉRIFIÉ] |
| **FamilySearch** | Registres numérisés | — | Compte obligatoire |
| **RetroNews** | Presse ancienne (faire-part 1860, 1883, 1899) | retronews.fr | Non testé, en partie payant |

| **Médiathèque de Carcassonne, fonds Mahul** | Manuscrits : « Reconnoissances de Canecaude, 1779 » (n° 218), « Lieve de Villardonnel, 1680 » (n° 212) | Notices CCFr ; demande de copie | OK (notices) |
| **La Roque et Barthélemy, *Catalogue des gentilshommes* (1789)** | Assemblées de la noblesse par bailliage | archive.org `cataloguedesgent01laro`, `…02laro` | OK |

## Écosse

| Source | Ce qu'on y trouve | Comment | Accès |
|---|---|---|---|
| **ScotlandsPeople** | Registres paroissiaux (OPR) d'avant 1855, dont le Canongate | scotlandspeople.gov.uk | Navigateur, compte et crédits payants |
| **National Records of Scotland, catalogue** | Archives du bourg du Canongate, abbaye de Holyrood | catalogue.nrscotland.gov.uk | Non testé |
| **Edinburgh City Archives** | Rôles de bourgeois du Canongate | edinburgh.gov.uk (City Archives) | Non testé ; sur demande |
| **Scottish Record Society** (archive.org) | Registres imprimés : mariages Holyrood/Canongate 1564-1800 | `python scripts/archive.py cherche 'title:(canongate)'` | OK |
| **The National Archives (Kew), Discovery** | Catalogue de toutes les archives du Royaume-Uni, dont les fonds écossais décrits | `https://discovery.nationalarchives.gov.uk/API/search/records?sps.searchQuery=TERME` (JSON) | OK (2026-12-09) |
| **National Library of Scotland, Digital Gallery** | Annuaires d'Édimbourg (Post Office directories), cartes, imprimés | `https://digital.nls.uk/` ; cartes : maps.nls.uk | Navigateur (« Human Verification », 2026-12-09) |
| **British History Online** | Sources imprimées et histoire locale britanniques, texte intégral | `https://www.british-history.ac.uk/search?query=TERME` | Navigateur (défi anti-robot, 2026-12-09) |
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

Lancer `dedans` pour chaque graphie (liste dans `METHODE.md`). Les gros téléchargements vont dans `data/private/telechargements/` (non versionné).
