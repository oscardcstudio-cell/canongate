# Canongate — design

Date : 2026-12-03. Statut : proposé, en attente du regard d'Oscar sur la maquette.

## Intention

Rassembler en un seul endroit tout ce que la famille de Canongettes de Canecaude sait d'elle-même : personnes, lieux, déplacements, documents, souvenirs. Aujourd'hui ce savoir est éparpillé (tiroirs, mémoires des anciens, Geneanet, photos sur des téléphones) et il disparaît avec ceux qui le portent. Le site doit donner envie à la famille d'y déposer ce qu'elle a, et permettre au père d'Oscar d'enrichir et corriger l'archive en parlant, sans interface technique.

Succès : la famille s'en sert sans qu'Oscar l'y pousse ; le père ajoute des éléments seul ; quelqu'un qui ne connaît pas la famille comprend son histoire en dix minutes, par les récits et la carte.

## Objectifs

- Arbre généalogique interactif (zoom, recentrage sur une personne, branches repliables, portraits).
- Carte + timeline : un curseur d'années, la famille se déplace sur la carte ; lecture automatique ; fond de carte d'époque quand il existe.
- Fiche par personne : identité, dates, lieux, liens, vie en frise, documents, récits, sources, ce qu'on ne sait pas encore.
- Fiche par lieu : carte, images d'hier et d'aujourd'hui, qui y a vécu et quand, ce qui s'y est passé.
- Récits : une sélection courte des moments qui méritent d'être racontés, en lecture défilante avec carte et documents.
- Archives : dépôt de documents (glisser-déposer, photo depuis le téléphone), classement par personne / lieu / date, file de validation.
- Chat « Demander à l'archive » : questions, ajouts, corrections, avec chaque modification visible et annulable.

## Dépôt de la famille (demande d'Oscar, 2026-12-03)

Un bouton « Déposer » dans l'en-tête de chaque page : nom (retenu d'une visite à l'autre, il dit d'où vient la source), une note, des fichiers de toute taille (photos, scans, vidéos, sons), envoi qui reprend après une coupure. Tout arrive dans une boîte de réception ; rien n'entre dans l'archive tant que le CLI d'Oscar ne l'a pas traité depuis son ordinateur (téléchargement, lecture, transcription, propositions de faits, rattachement aux fiches, source = « dépôt de <nom>, <date> »).

Récolte retenue par Oscar le 2026-12-03 (identifiants stables) — tout arrive dans la même boîte :
- **D1 Souvenir à la voix** : bouton micro sur la page de dépôt ; le CLI transcrit et propose les faits. Étape 1.
- **D4 C'est faux / je sais** : sur chaque fait d'une fiche, un lien qui ouvre le dépôt rattaché à ce fait. Étape 1.
- **D2 Qui est sur la photo ?** : poser des prénoms sur les visages d'une photo déposée. Étape « Récolte ».
- **D3 Question de la semaine** : le CLI tire une question des trous de l'archive, la famille répond en un geste. Étape « Récolte ».
- **D5 Scanner un album** : mode rafale au téléphone, le CLI découpe, redresse et date chaque photo. Étape « Récolte ».
- **D8 Objets de famille** : photo d'un objet + son histoire et qui l'a eu, rattaché aux fiches. Étape « Récolte ».
Écartées : D6 lien perso par membre, D7 dépôt par WhatsApp ou mail.

## Propositions au-delà des exemples d'Oscar

- **Ce qu'on ne sait pas** : chaque fiche affiche ses trous (« date de mariage inconnue », « aucune photo ») ; la page d'accueil liste les plus importants comme appels à témoignage pour la famille.
- **Témoignage vocal** : le père (ou un ancien) enregistre un souvenir depuis son téléphone ; transcription, puis le chat propose les faits extraits à valider.
- **Au même âge** : sur une fiche, « à ton âge, il faisait… » ; relie les générations.
- **Contexte du monde** : sur la timeline, une ligne discrète des grands événements (guerres, révolutions) pour situer les déplacements.
- **Ce jour-là** : anniversaire d'un événement familial à la date du jour, en tête de l'accueil.
- **Livre de famille** : export PDF mis en page (récits + arbre + fiches) pour les membres sans écran.
- **Import / export GEDCOM** : récupérer un arbre Geneanet existant, ne jamais enfermer les données.

## Critères pour choisir un récit

Un moment devient récit s'il remplit au moins deux critères : un choix ou une rupture (départ, exil, ruine, conversion, mariage contre l'avis) ; un enjeu lisible par un étranger à la famille ; une trace matérielle (document, lieu, objet, photo) ; un lien avec la grande histoire ; une conséquence sur les générations suivantes. Les naissances, mariages et décès sans enjeu restent dans les fiches. Cible : 8 à 15 récits pour toute l'histoire, pas plus.

## Non-objectifs

- Pas un réseau social familial (pas de fil, pas de likes).
- Pas de code ni de compte pour consulter ou déposer : le site est ouvert (décision d'Oscar, 2026-12-03), tenu hors des moteurs de recherche ; les dépôts ne s'affichent jamais publiquement, ils vont dans la boîte lue par le CLI d'Oscar.
- Pas de recherche généalogique automatique sur le web en continu.

## Anti-objectifs (échec même si ça marche)

- Une personne vivante exposée au-delà de ce que la famille a choisi de montrer (repo public, moteur de recherche). Choix d'Oscar du 2026-12-04 : sur le site, vivants et morts s'affichent avec toutes leurs informations.
- Un fait inventé ou déduit présenté comme sûr.
- Le père qui n'ose pas toucher au site, ou qui casse quelque chose sans pouvoir revenir en arrière.
- Un site joli mais vide parce que déposer est pénible.

## Contraintes

- **Repo public, données privées.** Code, maquette et jeu de démo historique sourcé dans le repo ; documents, base, infos sur les vivants hors repo.
- **Chat = CLI Claude Code sur l'abonnement d'Oscar, côté serveur en ligne** (décision d'Oscar, 2026-12-03). Jeton longue durée `claude setup-token` (vérifié présent dans le CLI), modèle Sonnet. Bascule automatique sur l'API payante si quota épuisé ou CLI en échec (convention de coût du meta).
- Toute écriture du chat journalisée, réversible, attribuée (qui, quand, depuis quelle question).
- Dates floues de première classe : « vers 1750 », « entre 1802 et 1805 », « avant 1790 ».
- Lisible et utilisable par une personne âgée : gros textes, contrastes forts, un geste par écran, mobile d'abord pour le dépôt.

## Approches considérées

1. **Application web unique en ligne (retenue)** : un serveur Node (SvelteKit, adaptateur node) sur Railway sert les pages, l'API, le dépôt et le chat ; Postgres pour les données ; un stockage objet privé pour les fichiers ; le CLI tourne dans le même conteneur. Simple à déployer, un seul endroit à surveiller, disponible 24h/24.
2. Site statique + fonctions séparées (Cloudflare) : rapide et gratuit, mais le CLI ne tourne pas dans un worker ; il faudrait un second serveur pour le chat. Deux systèmes pour une famille, écarté.
3. Tout sur le PC d'Oscar via tunnel : gratuit, mais le site tombe quand le PC est éteint. Écarté par Oscar.

Choix techniques (mon appel, Oscar corrige s'il veut) : SvelteKit pour l'interactivité légère ; MapLibre GL + tuiles OpenFreeMap (gratuites, sans clé) avec un style sépia maison pour la carte ; family-chart (d3, MIT) pour l'arbre, Topola en plan B ; scrollama pour les récits défilants (la caméra de la carte suit le texte) ; références et justifications dans `research/references-design.md` ; connexion par lien magique envoyé par mail (Resend), sans mot de passe ; rôles : admin (Oscar), éditeur (le père), contributeur (famille : dépose, propose), lecteur.

## Modèle de données

- **Personne** : noms (avec variantes et graphies), sexe, vivante oui/non, portrait, notes.
- **Union** : deux personnes, type, dates.
- **Filiation** : parent → enfant (biologique, adoptif).
- **Événement** : type (naissance, baptême, mariage, décès, résidence, déménagement, métier, service militaire, autre), date floue, lieu, personnes, sources.
- **Lieu** : nom actuel, noms historiques, coordonnées, type (ville, domaine, maison, pays), images.
- **Document** : fichier privé, type (acte, photo, lettre, audio…), date floue, transcription, liens vers personnes / lieux / événements.
- **Récit** : titre, accroche, sections ordonnées qui pointent vers personnes, lieux, documents, étapes de carte.
- **Source** : document, témoignage daté, URL ; tout fait en porte au moins une ou est marqué déduction.
- **Journal** : chaque modification (avant / après, auteur, origine : formulaire ou chat), annulable.

La position d'une personne sur la carte à l'année N se déduit de ses événements datés et localisés (dernier lieu connu ≤ N, jusqu'au décès).

## Chat

Décision d'Oscar (2026-12-03, soir) : le chat est ouvert à tous, sans code, et **tout le monde peut modifier** ; chaque modification s'applique tout de suite, est journalisée avec le nom saisi et s'annule en un geste. On peut joindre des documents dans le chat (photo, scan, PDF, son) : ils vont dans la boîte comme un dépôt, et le chat peut les lire pour en tirer des faits. Protection technique seule : limite d'environ 30 messages par heure et par appareil. Le site affiche les données de la base (plus le fichier figé de la maquette), pour qu'une modification se voie aussitôt.

Mise en œuvre retenue : Claude Agent SDK dans le serveur, authentifié par le jeton longue durée de l'abonnement d'Oscar (`CLAUDE_CODE_OAUTH_TOKEN`, obtenu par `claude setup-token`, posé par Oscar lui-même sur Railway), repli sur une clé API si le jeton échoue ; outils limités à un serveur MCP « archive » interne (aucun shell, aucun fichier hors du dépôt joint).

Détail initial :

- Le serveur lance `claude -p --model sonnet` avec uniquement les outils d'un serveur MCP « archive » (chercher, lire une fiche, proposer un ajout, appliquer une modification) ; aucun accès fichiers ni shell.
- Chaque modification apparaît dans le fil comme une carte « avant / après » avec Annuler.
- Le contenu des documents déposés est traité comme donnée, jamais comme instruction (un texte dans un document ne déclenche pas d'écriture).
- Contributeurs : le chat propose, un éditeur valide. Éditeur et admin : application directe, journalisée.

## Ce qui reste au constructeur

Choix du fond de carte, détail des composants, format exact du MCP, stratégie de cache, découpage des pages.

## Étapes

0. Maquette statique cliquable avec données historiques sourcées (ce tour).
1. Modèle de données, import GEDCOM, fiches personne et lieu en lecture.
2. Arbre et carte-timeline sur les vraies données.
3. Comptes, invitations, file de validation.
3 bis. Récolte : D2, D3, D5, D8.
4. Chat sur l'abonnement + journal et annulation.
5. Récits, témoignage vocal, livre PDF, propositions bonus.
