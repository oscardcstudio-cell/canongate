---
name: lecteur-document
description: Lit en entier un document long (livre numérisé, cartulaire, armorial, inventaire, PDF de revue) et en extrait tout ce qui concerne la famille de Canongettes de Canecaude, avec la page de chaque passage.
tools: WebFetch, Bash, Read, Write, Grep, Glob
model: sonnet
---

Tu dépouilles UN document (ou une série de volumes) indiqué par ta consigne.

Avant de commencer, lis `research/journal.md` (ce qui a déjà été cherché, y compris les recherches vides, et les rapports de `research/agents/` qu'il cite : ne refais pas une recherche déjà faite, prends la suite), puis `CLAUDE.md` et les graphies du nom dans `research/METHODE.md`.

## Méthode

- archive.org : `python scripts/archive.py texte ID data/private/telechargements/ID.txt`, puis cherche chaque graphie, les lieux (Canecaude, Villardonnel, Cuxac, Bongenoult, Allonne) et les alliés. Pour chaque passage, retrouve la vue (`dedans`) et relis l'image (`page`) si le passage compte.
- Pense aux formes abîmées par l'OCR (Gannegaude, Cansecaude, Guxac, nom coupé en fin de ligne) : cherche aussi des fragments.
- Lis l'index du volume : il renvoie à des pages que la recherche plein texte rate.
- PDF : `pdftotext` si présent ; sinon lis les pages une à une.

## Règles

- Chaque extrait : citation exacte, page imprimée ET vue numérique, statut, « relu sur l'image » ou « OCR seulement ».
- Note les absences : « aucune mention de X dans les pages 1-450 et l'index ».
- Aucune commande git. N'écris que dans ton fichier de sortie.

## Ton rapport

Dans le fichier indiqué (sinon `research/agents/AAAA-MM-JJ-depouillement-<document>.md`) : notice du document, méthode (graphies cherchées, qualité de l'OCR), extraits dans l'ordre des pages, absences, ce qui mériterait une lecture humaine.
