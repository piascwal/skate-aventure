# Consignes pour les agents

- Lire `README.md` avant toute modification.
- Toute modification se termine par `npm run check` (types, lint, format, tests) ; `npm run format` corrige le format.
- Aucun fichier au-delà de 300 lignes, fonctions de 40 lignes au plus (ESLint `max-lines`, `max-lines-per-function`).
- Incrémenter `version` dans `package.json` à chaque livraison (correctif = patch, nouveauté = mineure) : elle
  s'affiche sur l'écran titre et sert à proposer la mise à jour.
- Aucune image dans ce dépôt : tout vient de sprite-bank (`sprites.json`, `npm run sprites`). Une image qui manque
  s'ajoute à la banque ; une animation ou un objet de plus se demande dans `games/skate-aventure.json` de la banque.
- Le jeu se joue hors ligne : ne rien charger depuis un autre site (polices, scripts, CDN).
- Les réglages de gameplay restent ici (`src/jeu/reglages.ts`), jamais dans la banque.
- `src/jeu/` ne touche ni au DOM ni au canvas : la logique y est pure et testée.
- Les commandes sont décrites dans `src/jeu/commandes.ts` (clavier, tactile et menu Commandes lisent la même liste).
- Protocole réseau changé : incrémenter `APP.version` dans `src/reseau/protocole.ts`.
- Textes et commentaires en français.
