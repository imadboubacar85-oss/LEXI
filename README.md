# LEXI — Aide dans la Vie

LEXI est une assistante du quotidien en français : elle transforme une situation floue
(« je n'arrive pas à m'en sortir avec mon budget », « mon propriétaire garde ma caution »)
en **étapes concrètes**, avec les **ressources officielles** et les **bons numéros**.

## Ce que fait LEXI

- **15 fiches pratiques** réparties en 8 catégories : budget & argent, démarches, santé &
  bien-être, maison & cuisine, travail & études, famille & relations, numérique, organisation.
- **Réponses structurées** : titre, étapes, conseils, ressources officielles, relances cliquables.
- **Calculs utiles** : si tu cites un revenu, LEXI calcule la répartition 50/30/20 de ton budget.
- **Urgences traitées en priorité** : détresse, violences, danger immédiat → numéros 112, 3114,
  3919, 119, 3018 affichés avant tout autre contenu.
- **Mémoire de conversation** : une relance courte (« et pour les enfants ? ») reste dans le sujet.
- **Aucune clé API requise** : le moteur est déterministe, il fonctionne hors ligne.

LEXI ne remplace ni un médecin, ni un avocat, ni un conseiller financier : chaque fiche le rappelle
et renvoie vers les services publics compétents.

## Démarrer

```bash
npm install
npm start          # http://localhost:3000
npm run dev        # rechargement automatique
npm test           # 25 tests (moteur + API HTTP)
npm run build      # vérifie que tous les fichiers servis sont présents
```

## API

| Méthode | Route                 | Description                                        |
| ------- | --------------------- | -------------------------------------------------- |
| `GET`   | `/api/health`         | état du service et nombre de sujets                |
| `GET`   | `/api/topics`         | catégories, fiches et suggestions                  |
| `POST`  | `/api/chat`           | `{ message, sessionId? }` → réponse structurée      |
| `GET`   | `/api/history`        | `?sessionId=…` → messages de la session            |
| `POST`  | `/api/session/reset`  | `{ sessionId? }` → nouvelle session vide            |

Exemple :

```bash
curl -s -X POST http://localhost:3000/api/chat \
  -H 'Content-Type: application/json' \
  -d '{"message":"Je gagne 2 000 € par mois, comment budgéter ?"}'
```

Réponse : `{ sessionId, turn, intent, confidence, reply: { type, title, intro, figures, steps, tips, resources, followUps, disclaimer } }`.

## Structure

```
server.js                 démarrage HTTP (0.0.0.0, PORT)
src/app.js                application Express : API + fichiers statiques
src/store.js              sessions de conversation en mémoire (TTL 6 h, 60 messages)
src/assistant/engine.js   détection d'urgence, scoring des intentions, relances
src/assistant/intents.js  base de connaissances (fiches, ressources, suggestions)
src/assistant/normalize.js normalisation du français (accents, ponctuation)
src/assistant/money.js    lecture des montants en euros et formatage
public/                   interface de chat (HTML/CSS/JS, sans dépendance)
tests/                    tests node:test du moteur et de l'API
```

Les sessions sont volontairement stockées en mémoire : aucune donnée personnelle n'est persistée.
