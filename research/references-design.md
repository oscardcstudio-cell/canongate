# Références design — site d'histoire familiale privé (Canongate)

Recherche du 03.12.2026. Chaque URL a été ouverte (WebFetch) ou est apparue dans un résultat de recherche ; la mention « vu en résultat » signale une page non ouverte (souvent bloquée en 403). Les chiffres de version et de date viennent du registre npm et de l'API GitHub lus aujourd'hui. Ce qui est déduction est marqué **[déduction]**.

---

## 1. Exemples remarquables (10) et l'idée à reprendre

| # | Exemple | Pourquoi c'est bon | À reprendre |
|---|---|---|---|
| 1 | **Kindred Britain** (Stanford) — https://kindred.stanford.edu · fiche : https://informationisbeautifulawards.com/showcase/241-kindred-britain | Près de 30 000 personnes liées par mariage, filiation, fratrie ; trois vues d'un même jeu de données (Réseau, Chronologie, Géographie) avec réglages de couleur et de mise en page ; shortlist Information is Beautiful 2013, catégorie Interactive Visualization. Des listes éditoriales (« Sisters », « Most Viewed », « Opponents ») donnent des portes d'entrée sans connaître le nom à chercher. | Un même corpus, trois vues interchangeables (arbre / frise / carte). Des « parcours curatés » en page d'accueil plutôt qu'un champ de recherche. Lien direct vers l'état courant d'une vue (icône lien). |
| 2 | **ProPublica, « Living Apart »** (carte de la Grande Migration) — retour d'expérience : https://source.opennews.org/articles/anatomy-living-apart-map/ | Une série d'images, une par année de recensement (1890-2010), et l'année se choisit en balayant la carte à la souris ou au doigt. L'équipe a écarté les flèches de trajets, car les chiffres ne disent pas qui part. Le code du balayage tient en quelques lignes. | **Le curseur d'année = scrub direct sur la carte**, pas un petit slider en bas. Précalculer une image ou un état par année donne un rendu instantané et fluide. Ne dessiner un déplacement que si la source le prouve. |
| 3 | **Slave Voyages** (Emory) — vu en résultat : https://news.emory.edu/features/2019/06/documenting-slave-voyages | Refonte 2019 : cartes de routes, chronologie, carte animée de 14 289 traversées avec zoom sur une année, noms de navires et de personnes. | Des points qui voyagent sur une carte pilotée par le temps, avec la possibilité de s'arrêter sur une année. Garder le nom propre à portée de clic pour que les données restent humaines. |
| 4 | **Traces of Home** (SplitMango, Statamic) — https://tracesofhome.ca/ · fiche : https://statamic.com/showcase/traces-of-home | Chaque parcelle de la carte renvoie à une fiche de famille, des archives et du contexte historique ; filtres par nom, quartier, statut de propriété, exil et retour, résidence après dispersion, métier. | La carte comme **index des fiches** : un clic sur un lieu ouvre les familles, les documents et le contexte. Filtres narratifs (« exil / retour ») plutôt que filtres techniques. |
| 5 | **Gramps Web** — https://grampsweb.org/features · dépôt : https://github.com/gramps-project/gramps-web | Carte de tous les lieux, ligne qui relie les événements d'une vie, **superposition de cartes historiques** (image en média ou OpenHistoricalMap avec curseur temporel), chat IA branché sur la base, historique de révisions avec annulation, rôles, PWA, détection de visages et OCR. Dépôt actif (poussé le 02.12.2026), licence **AGPL-3.0**. | Le modèle de contribution : rôles + historique de révisions + annulation. Le chat qui **montre les outils qu'il appelle**. Les cartes anciennes en surcouche. Ne pas copier le code (AGPL) ; copier les idées. |
| 6 | **FamilySearch Memories** (appli) — https://www.familysearch.org/en/blog/using-the-familysearch-memories-app (article de 2014 : les écrans ont changé) | On capture d'abord (photo, voix, texte dicté), on identifie la personne ensuite ; enregistrement vocal jusqu'à 15 min ; fonctionne hors ligne et se synchronise ; étiquetage d'un visage d'un geste. | **Capturer d'abord, ranger après.** Pas de choix de personne obligatoire au dépôt. Le hors-ligne pour un téléphone en cave ou en campagne. |
| 7 | **Remento** — vu en résultat : https://en.wikipedia.org/wiki/Remento · https://fortune.com/2026/04/25/mark-cuban-shark-tank-remento-saving-memories-elderly-relatives-ai-startups-kindred-tales/ | Des questions envoyées par mail ou SMS ; la personne âgée répond **en voix ou en vidéo depuis un lien navigateur, sans appli**. L'IA transcrit puis rédige un récit réglable en longueur, ton et point de vue. Le livre garde des QR vers l'enregistrement d'origine. | Un lien magique + une question à la fois + la voix. Garder **l'audio original à côté du texte rédigé** : un concurrent note que la réécriture IA peut faire perdre la voix de la personne, donc le texte retravaillé ne remplace jamais l'enregistrement. |
| 8 | **Mapping the Republic of Letters** (Stanford) — https://republicofletters.stanford.edu/ | Plus de 57 000 lettres cartographiées dans le temps ; une courbe « distance moyenne parcourue par les lettres » épaisse selon le volume ; cartes par auteur (Voltaire). | La **correspondance comme trajet** : une lettre familiale entre deux lieux est un arc dans le temps, donc les lettres déposées alimentent la carte sans saisie supplémentaire. |
| 9 | **Great Migration / European immigration maps** (Université de Washington) — https://depts.washington.edu/moving1/index.shtml | Cartes interactives par vague migratoire, hébergées par une équipe d'histoire publique. | Référence de ton sobre pour des migrations dans un cadre d'histoire, pas de spectacle. (Page non lue en détail : usage comme repère, pas comme modèle d'interface.) |
| 10 | **Mapbox, « How to build a scrollytelling map »** — https://www.mapbox.com/blog/how-to-build-a-scrollytelling-map (vu en résultat) et Migration Trail via https://blog.mapbox.com/visualizing-stories-of-migration-dbcbccd76dd9 (vu en résultat, 403 à l'ouverture) | La technique de référence : le texte défile, la carte vole vers le lieu du paragraphe. Migration Trail suit deux migrants fictifs en temps réel avec carte, graphique et texte. | Les **récits** (page de moment marquant) peuvent être des scrollytelling cartographiques : chaque paragraphe pilote la caméra. Brique open source : `scrollama` (voir §2). |

Aussi vus : **Irish Virtual Record Treasury** (Ebow Digital ; nominé Awwwards, 12.08.2022) — https://www.awwwards.com/sites/irish-virtual-record-treasury · site : http://virtualtreasury.ie/ — recréation numérique d'archives généalogiques détruites en 1922, utile pour la présentation des documents, mais la page Awwwards ne détaille pas ses choix d'interface.

**Trous à signaler.** Je n'ai trouvé aucun site généalogique primé « Site of the Day » Awwwards, ni de pièce The Pudding ou Guardian/NYT sur la généalogie familiale (recherches menées, résultats vides). Le terrain « beau » est occupé par le data-journalisme (ProPublica, Stanford) et non par des sites de famille. Le design d'un site de famille élégant est donc plutôt à inventer qu'à copier **[déduction]**.

---

## 2. Bibliothèques open source (état au 03.12.2026)

Poids : « installé » = taille décompressée du paquet npm, pas le poids envoyé au navigateur (qui est bien plus petit avec un bundler). Je n'ai pas mesuré le poids gzip, sauf relatives-tree (annonce de ~3,5 ko gz vue en résultat).

### Arbres

| Lib | Licence | Version / dernière activité | Notes |
|---|---|---|---|
| **family-chart** (donatso) — https://github.com/donatso/family-chart | MIT sur GitHub ; **ISC** dans le paquet npm 0.9.0 (incohérence à lever, les deux sont permissives) | npm 0.9.0 du 21.10.2025 ; dernier push 08.04.2026 ; 804 étoiles | D3, cartes SVG ou HTML, API d'édition (EditTree, formulaire intégré), types TypeScript. Pas de GEDCOM natif. Version < 1.0 et rythme qui ralentit. Édition intégrée = utile pour l'assistant. Doc : donatso.github.io/family-chart-doc (vue en résultat). Une version « premium » existe dans un autre dépôt. |
| **Topola** + **topola-viewer** — https://github.com/PeWu/topola · https://github.com/PeWu/topola-viewer | Apache-2.0 | topola 3.12.0 du 18.11.2026 ; viewer poussé le 01.12.2026 | Très actif. Vues ancêtres, descendants, sablier, « relatives », « fancy chart » (éventail). Lit le GEDCOM (via le viewer). ~239 ko installé. Le plus sûr côté maintenance ; look plus académique, à habiller. |
| **relatives-tree** (SanichKotikov) — https://www.npmjs.com/package/relatives-tree | MIT | 3.2.2 du 16.03.2025 ; dernier push 23.03.2025 | Calcule seulement positions et connecteurs (~3,5 ko gz), tu rends comme tu veux. Idéal si on dessine l'arbre soi-même (DA sur mesure). Calme depuis 2025. |
| **d3-dag** — https://www.npmjs.com/package/d3-dag | MIT | 2.0.0 du 23.11.2026 | Layout de graphes orientés ; un arbre familial a des unions, ce n'est pas un arbre pur, donc d3-dag convient mais demande de modéliser les couples **[déduction]**. |
| **dTree** | MIT | 0.0.7 du 15.09.2014 | **Abandonné** depuis 2014. À écarter. |
| react-family-tree | MIT | 3.2.0 du 18.07.2022 | Dormant. À écarter si on veut du neuf. |
| yFiles FamilyTreeLayout (commercial) — https://docs.yworks.com/yfiles-html/api/FamilyTreeLayout.html | Commercial | — | Cité pour mémoire : non retenu (non open source). |

### Cartes

| Lib | Licence | Version | Notes |
|---|---|---|---|
| **MapLibre GL JS** — https://github.com/maplibre/maplibre-gl-js | BSD-3 | 6.20.0 du 27.11.2026 ; 12,2 k étoiles | Choix par défaut : vectoriel, rotations, style personnalisable (couleurs sépia, polices), WebGL. Poids installé ~30 Mo (paquet complet, pas le bundle). |
| **deck.gl** (`@deck.gl/geo-layers` = TripsLayer, `@deck.gl/layers` = ArcLayer) — https://github.com/visgl/deck.gl · TripsLayer : https://deck.gl/docs/api-reference/geo-layers/trips-layer | MIT | 9.4.2 du 24.11.2026 ; 14,9 k étoiles | TripsLayer anime des trajets de `[lng, lat, timestamp]` selon un `currentTime` : colle au « curseur d'année ». Se branche sur MapLibre via `@deck.gl/mapbox` (9.4.2). **Surdimensionné** pour quelques dizaines de personnes **[déduction]** : voir stack. |
| **Leaflet** — https://leafletjs.com | BSD-2 | 1.9.4 du 18.05.2023 | Stable mais figé depuis 2023 ; raster uniquement. Écarté au profit de MapLibre. |
| **PMTiles** (`pmtiles`) — https://protomaps.com/faq | BSD-3 | 4.5.0 du 10.08.2026 | Un seul fichier de tuiles à héberger soi-même, sans serveur de tuiles. |
| **Allmaps** (`@allmaps/maplibre`) — https://allmaps.org/ | MIT (paquet) | 1.0.0-beta.44 du 22.09.2026 ; dépôt actif (poussé 03.12.2026) | Géoréférence des cartes IIIF et les **plaque sur MapLibre** sans fabriquer de tuiles. Plugins MapLibre, OpenLayers, Leaflet ; sorties XYZ, GeoTIFF. Encore en bêta. |

### Fonds de carte gratuits

- **OpenFreeMap** — https://openfreemap.org : gratuit, sans clé, sans limite de vues sur l'instance publique, MIT, usage commercial permis ; styles Positron, Bright, Liberty, Dark, Fiord, 3D ; attribution OSM/OpenMapTiles requise (MapLibre la pose seule) ; auto-hébergeable. Ouvert : j'ai lu la page.
- **Protomaps** — https://protomaps.com/faq : PMTiles auto-hébergés, BSD.
- **Stadia Maps (Stamen Toner / Watercolor)** — https://stadiamaps.com/faqs/ : palier gratuit 200 000 crédits/mois, **non commercial** ; l'aquarelle Stamen est la plus « beau » du lot **[déduction de goût, à valider par Oscar]**. Termes à rechecker avant usage.
- Un style **sépia sur mesure** se fait en modifiant le JSON de style MapLibre (Positron ou Liberty) : pas de style sépia prêt à l'emploi trouvé.

### Cartes historiques

- **IGN Remonter le temps**, **Cassini (BnF/IGN)**, **États-majors** : cartes déjà mises en ligne sur Géoportail (communiqué IGN : https://www.ign.fr/files/default/2024-11/CP-BnF-Gallica-IGN-Carte-Cassini.pdf, vu en résultat) ; les minutes d'état-major sont téléchargeables gratuitement sur remonterletemps.ign.fr (vu en résultat) ; catalogue data.gouv : https://www.data.gouv.fr/datasets/cartes-anciennes-dematerialisees (licence « Other (Open) », **vague : relire les conditions exactes**). **Non vérifié : si les couches historiques sont exposées en WMTS, et sous quels identifiants.** À contrôler dans le GetCapabilities de la Géoplateforme avant de s'engager.
- **David Rumsey** — https://www.davidrumsey.com/view/georeferenced-maps : cartes géoréférencées et manifestes IIIF utilisables dans Allmaps ; **je n'ai pas trouvé de source confirmant des tuiles XYZ publiques**, et les conditions de réutilisation ne sont pas lues : à vérifier.
- **Old Maps Online** : recherche menée, non ouvert, aucun résultat exploitable. Non évalué.
- **OpenHistoricalMap** : mentionné par Gramps Web (curseur temporel sur des cartes vectorielles). Non évalué en propre.

### Frise / timeline

| Lib | Licence | Version | Notes |
|---|---|---|---|
| **vis-timeline** — https://github.com/visjs/vis-timeline | Apache-2.0 OU MIT | 8.5.6 du 26.10.2026 ; poussé 03.12.2026 | Frise zoomable avec groupes (une ligne par personne) : bon pour une vue « vies en parallèle ». Paquet lourd (~78 Mo installé), look daté à reskinner **[déduction]**. |
| **TimelineJS** (Knight Lab) — https://github.com/NUKnightLab/TimelineJS3 | MPL-2.0 | 3.9.13 du 26.07.2026 | Chronologie narrative à cartes ; un source Google Sheets ou JSON. Peu personnalisable ; MPL oblige à partager les modifs du fichier. |
| **StoryMapJS** (Knight Lab) | — | — | Non vérifié aujourd'hui (je n'ai pas ouvert la page). |
| **scrollama** — https://www.npmjs.com/package/scrollama | MIT | 3.2.0 du 17.06.2022 | Déclenche des étapes au défilement ; stable, sans nouveautés depuis 2022 (peu de raisons d'en avoir). |

**Pour le curseur d'année de la carte : un `<input type="range">` stylé + une petite frise maison** sera plus beau et plus léger que vis-timeline **[déduction]** ; garder vis-timeline pour une page « vues en parallèle » si besoin.

---

## 3. Formats de données

- **GEDCOM 5.5.1** : format texte hérité, le plus répandu. Ne contient que des **liens** vers les médias, jamais les images (https://www.fhug.org.uk/kb/kb-article/exporting-a-family-tree-with-without-media/, vu en résultat).
- **FamilySearch GEDCOM 7.0** (mai 2021, spec : https://gedcom.io/specifications/FamilySearchGEDCOMv7.html ; présentation : https://www.familysearch.org/en/blog/gedcom-file-7) : UTF-8 uniquement, ambiguïtés de 5.5.1 levées, **GEDZip (.gdz)** pour emballer photos et fichiers, licence Apache-2.0, dépôt https://github.com/FamilySearch/GEDCOM. Des correctifs 7.0.x existent (7.0.15 à 7.0.17 vus selon les sources) ; je n'ai pas pu confirmer lequel est le dernier. Un fichier 7.0 n'est pas lisible par un logiciel qui ne connaît que 5.5.1. Peu de logiciels exportent le 7 aujourd'hui (source forum, vu en résultat) ; l'export FamilySearch est en 7.
- **GEDCOM X** (https://developers.familysearch.org/main/docs/gedcom-x) : modèle conceptuel + sérialisations JSON et XML, base de l'API FamilySearch ; référence Java https://github.com/FamilySearch/gedcomx-java. Utile comme **inspiration de modèle de données** (personnes, relations, événements, sources, lieux) plutôt que comme format d'échange avec Geneanet ou Ancestry.
- **Importer depuis Geneanet / Ancestry** (retours de forums et pages d'aide, non une doc officielle Geneanet) :
  - Geneanet : seul le propriétaire exporte ; choisir « Toute la généalogie », limite « Aucune » ; cocher « Arbre en ligne » si l'arbre est masqué ; **les individus d'arbres liés n'apparaissent pas** ; un export partiel perd des liens de filiation (forum Geneanet : https://www.geneanet.org/forum/viewtopic.php?p=2877053). Doc officielle : non trouvée.
  - Ancestry : le GEDCOM est du texte seul, **sans photos ni médias** ; seul le propriétaire peut l'exporter ; Ancestry bloque le téléchargement de médias par des services tiers (page d'aide : https://help-redir.ancestry.com/hc/en-ca/articles/53933352542867-Uploading-and-Downloading-Trees ; MyHeritage : https://www.myheritage.com/help/en/articles/12851474-how-can-i-export-a-gedcom-file-from-ancestry-com-to-bring-it-to-myheritage).
  - Conséquence : **l'import ramène les personnes, les liens, les dates et les lieux ; photos et actes sont à redéposer** (dépôt par la famille). Les lieux GEDCOM sont du texte libre, donc à géocoder et à valider à la main **[déduction]**.
- **Parseurs JS** (npm, lus aujourd'hui) : `read-gedcom` 0.3.2 (2022, MIT), `parse-gedcom` 2.0.1 (2021), `gedcom` 3.0.9 (déc. 2025, ISC), `gedcom-ts` 2026.9.0 (licence à lire). Le viewer Topola lit déjà le GEDCOM : sa logique peut servir de contrôle. Aucun n'a été testé.
- **Recommandation de modèle interne [déduction]** : ne pas stocker du GEDCOM ; stocker des **personnes, événements (type, date avec précision, lieu, source) et lieux (coordonnées + précision)**, puis exporter en GEDCOM 7 / GEDZip. C'est ce qui permet carte et frise : un déplacement est une suite d'événements datés, pas un champ.

---

## 4. Patterns UX pour une personne âgée qui contribue

Sources : https://smashingmagazine.com/2024/02/guide-designing-older-adults · https://www.w3.org/WAI/WAI-AGE/targeted.html · https://www.nngroup.com/alertbox/seniors.html (les trois vues en résultat, non ouvertes sauf FamilySearch ci-dessus).

- **Une question par écran**, gros contrôles (repère 44×44 à 48×48 px, espacés), pas de glisser fin ni de geste précis. Les erreurs au-dessus du champ, jamais rouge seul.
- **Plusieurs modes d'entrée au choix** : voix, photo, texte. La voix est à prioriser pour les tâches simples (source académique unique).
- **Capturer d'abord, ranger ensuite** (FamilySearch Memories) : envoyer une photo sans dire qui, la personne étant identifiée après par la famille ou par l'assistant.
- **Sans compte ni appli** : lien personnel envoyé par la famille ou un SMS, ouvert dans le navigateur (Remento). **[déduction]** : lien magique à durée longue, révocable, au nom de la personne.
- **Hors ligne puis synchro** (FamilySearch Memories) ; sauvegarde automatique, « reprendre plus tard » (recommandation WAI-AGE pour les formulaires longs).
- **Dictée corrigeable** : la transcription s'affiche, on la corrige ou on la relit à voix haute ; le titre aussi peut être dicté (FamilySearch Memories).
- **Garder l'audio original** à côté du texte, car la réécriture automatique peut effacer la voix (Remento).
- **Dépôt de documents** : photo directe depuis le téléphone (appareil photo ouvert d'un geste) + glisser-déposer sur ordinateur ; plusieurs images à la suite ; lecture OCR et détection de visages en option (Gramps Web les propose).
- **Assistant conversationnel : proposer, ne jamais écrire seul [déduction à valider avec Oscar]** : l'assistant reformule (« Tu as dit que Marcel est parti à Alger en 1954 ; je note ? »), la personne confirme d'un mot ou d'un bouton, et la modification part en file de **modération** avant publication. Gramps Web montre quels outils son chat appelle, ce qui est bon pour la confiance. Historique et annulation à chaque changement (Gramps Web).
- **Modérateur** : une file « à valider » avec avant / après côte à côte, une action par ligne ; rôles (lecteur, contributeur, modérateur) ; ce qui touche une personne vivante ne se publie qu'après accord **[déduction : contrainte de vie privée à vérifier, RGPD]**.

---

## 5. Choisir les « moments qui méritent d'être racontés »

Aucune source trouvée ne donne une grille unique ; les critères ci-dessous viennent de pratiques d'histoire orale (Getty : https://www.getty.edu/education/k-12-learning/every-voice-has-a-story-oral-histories-of-changemakers/tips-for-creating-a-great-oral-history ; guide de l'American Social History Project, CUNY : https://oralhistory.ashp.cuny.edu/pages/background/bgInterOralHist.html ; manuel Texas via https://www.baylor.edu/content/services/document.php/33213.pdf — sources vues en résultat, non lues entièrement) et de la structure des projets ci-dessus.

1. **Tournant** : un épisode après lequel la personne n'est plus la même (départ, deuil, rencontre, guerre, métier). Protocole de « life story » à tournants (source de provenance faible).
2. **Changement de lieu ou de statut** : tout ce qui crée un déplacement sur la carte. Il alimente directement l'animation (ProPublica, Slave Voyages).
3. **Histoire « emblème »** : celle que la famille raconte toujours, avec valeur ou leçon (les « iconic stories » de l'étude d'histoire orale citée par la recherche).
4. **Trace documentaire disponible** : une lettre, un acte, une photo permet de montrer plutôt que de dire (Mapping the Republic of Letters).
5. **Trou à combler** : ce que personne ne sait encore, ou ce qui reste en mémoire d'un seul témoin âgé (manuel d'histoire orale Texas) : **priorité de collecte**, pas de rédaction.
6. **Citation mémorable** : une phrase exacte du témoin à garder entre guillemets (Getty).
7. **Recoupement** : le témoignage oral n'est qu'une source parmi d'autres ; noter ce qui est confirmé par un document et ce qui est seulement raconté (manuel Texas).

**Proposition de règle de sélection [déduction] :** un moment devient « moment marquant » s'il coche au moins deux critères parmi tournant, lieu changé, histoire emblème, et s'il a au moins une trace (document ou voix enregistrée). Les autres restent dans la fiche de la personne.

---

## 6. Fiches d'objets de famille

Pages vues en résultat de recherche (29.12.2026), non ouvertes une par une.

| Référence | Ce qu'on en prend |
|---|---|
| V&A, encrier de l'amiral Anson : https://collections.vam.ac.uk/item/O157921/inkstand-lamerie-paul-de/ | l'objet en grand, un cartel court à côté, puis son histoire et sa provenance |
| Cooper Hewitt, Object Timeline : https://labs.cooperhewitt.org/?p=1487 | l'objet a une vie datée, pas seulement une date de fabrication |
| museum-digital, frise d'un objet : https://blog.museum-digital.org/2023/02/19/a-timeline-for-an-objects-history-within-the-museum/ | une étape par changement de main |
| OwnershipTracker (Oxford) : https://ora.ox.ac.uk/objects/uuid:48120d09-0f25-4af8-9187-9e63310d7e12/files/sbk128d420 | une suite d'étapes se lit mieux qu'un graphe |
| GenerationStory, Family Heirloom Archive, Artifcts : https://apps.apple.com/app/artifcts/id1580957380 | photo, histoire, personnes : trois choses suffisent pour commencer |
| Family Tree Magazine : https://www.familytreemagazine.com/premium/cyber-solutions-cataloging-heirlooms/ | quoi demander : ce que c'est, d'où il vient, qui l'a eu |

Retenu : l'objet d'abord, le cartel à droite, l'histoire, puis « De main en main ». Le trait du parcours porte le statut (plein, tireté, pointillé) et reste ouvert là où l'on perd l'objet.

---

## Stack recommandée [déduction à valider]

- **Front** : un framework au choix de l'équipe (SvelteKit ou React/Vite) avec **MapLibre GL JS** + **OpenFreeMap** (ou Protomaps/PMTiles auto-hébergé pour ne dépendre de personne), style retouché en sépia.
- **Carte pilotée par le temps** : commencer avec les marqueurs MapLibre interpolés à l'année du curseur (scrub direct sur la carte, comme ProPublica). Passer à **deck.gl TripsLayer** seulement si les trajets doivent laisser une traînée animée ou si le nombre de personnes grandit.
- **Arbre** : **family-chart** (édition intégrée, MIT) pour démarrer ; plan B **Topola** (Apache, très actif) ; si une DA très personnelle est voulue, **relatives-tree** pour la mise en page + rendu maison.
- **Cartes anciennes** : **Allmaps** (bêta) ou tuiles IGN après vérification WMTS et licence.
- **Récits** : scrollytelling avec **scrollama** + caméra MapLibre.
- **Données** : personnes / événements datés / lieux géocodés ; import **GEDCOM 5.5.1 et 7**, export GEDCOM 7 (GEDZip) ; médias stockés à part.
- **Assistant vocal** : lien sans compte, une question à la fois, dictée + audio conservé, l'assistant propose, la personne confirme, un modérateur valide. Choix du moteur de transcription et du modèle **non étudiés ici** : à instruire dans une recherche dédiée.
