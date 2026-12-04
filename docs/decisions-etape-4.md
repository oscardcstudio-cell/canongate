# Étape 4 (chat) — décisions prises en cours de route

Relevé du journal d'exécution (3-4 décembre 2026).

- Ruling: identifiants au choix d Oscar (jeton abonnement ou clé API) — même code ; politique Anthropic signalée à Oscar (docs Agent SDK : pas de connexion claude.ai offerte à des tiers sans accord) — coût si faux : rien côté code
- Ruling: Task 2 doit refuser tout identifiant hors ^[a-z0-9_-]+$ à l'écriture (défense des deux côtés)
- Ruling: ids de personnes opaques p-xxxxxxxxxx ; le chat ne peut jamais passer vivant → décédé (seul Oscar) ; source obligatoire aussi pour modifier_personne ; un appel d'outil = une transaction + numéro de groupe
- Ruling: annulation = seulement les écritures du chat, signées HMAC par le serveur, jamais vivant→décédé, limitée par IP ; Read natif retiré, remplacé par un outil MCP serveur `depot.lire_fichier` ; 3 exécutions simultanées max, 1 par IP et par conversation, 120 s, budget 0,5 $ ; dépôt joint seulement avec sa clé et au statut « nouveau »
- Ruling: plafonds par défaut 150 réponses/jour et 5 $/jour (variables CANON_CHAT_MAX_JOUR, CANON_CHAT_MAX_USD_JOUR, interrupteur CANON_CHAT_OFF) — montants à confirmer par Oscar
- Question à Oscar : structure familiale des vivants (liens parents/enfants visibles publiquement) — sa décision
- Clos : 32d17ac en ligne (bca58d8a SUCCESS) ; dépôt réel OK ; essai du moteur dans le conteneur en utilisateur node : démarre, échoue seulement sur la clé (attendu) ; décisions Oscar : vivants en entier, plafond 50 réponses / 2 $
