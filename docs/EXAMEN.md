# Examen — Projet 07 : Fitness Tracker React + Express + JSON

**Règle :** ferme tous les fichiers de code. Tu as le droit de regarder `FICHES.md` **uniquement** pour la question 1. Corrigé dans `CORRIGE.md`, à n'ouvrir qu'à la fin.

Durée cible : 30–40 min. Barème : **/40**.

---

## Partie A — Compréhension (10 pts)

Réponds en une ou deux phrases maximum.

1. Pourquoi `dotenv.config()` est-il appelé avant `app.listen()` ? **(1)**
2. Quelle est la différence entre un code `400` et un code `404` ? Donne un exemple de chaque dans ce projet. **(1)**
3. Pourquoi les middlewares `notFound` et `errorHandler` doivent-ils être placés **en fin** de `app.js` ? **(1)**
4. À quoi sert `asyncHandler` et quel problème résout-il avec Express 4 ? **(1)**
5. Dans `{ ...store.workouts[index], ...clean, updatedAt }`, pourquoi l'ordre des spreads est-il important ? **(1)**
6. Pourquoi lire **tout** le stockage avec `readStore()` avant un POST, au lieu d'écrire seulement le tableau des séances ? **(1)**
7. Comment `validateWorkout` refuse-t-il une date comme `2026-02-31` ou une date future ? **(1)**
8. Pourquoi tester `source.duration === ''` avant `Number(source.duration)` ? **(1)**
9. Comment le backend calcule-t-il le respect des objectifs hebdomadaires ? **(1)**
10. Quelle est la différence entre `--watch` de Node et le HMR de Vite ? **(1)**

---

## Partie B — Prédiction de comportement (8 pts)

Pour chaque situation, dis ce qui se passe et pourquoi.

11. Tu envoies `POST /api/workouts` avec `{ "date": "2030-01-01", "duration": 0, "calories": -5 }`. Quel statut et quels messages ? **(2)**
12. Tu envoies `GET /api/workouts/123`. Quel statut ? Pourquoi pas un 404 ? **(2)**
13. Tu oublies de mettre à jour `vite.config.js` et Vite reste sur le port 5173. Que se passe-t-il côté CORS et côté ports ? **(2)**
14. Dans `api/workouts.js`, tu places `headers` **avant** `...options`. Quel est le risque pour `createWorkout` ? **(2)**

---

## Partie C — Écriture de mémoire (14 pts)

**Interdiction de copier.** Écris le code requis.

15. Écris `validateWorkout(input, { partial = false })` complet : date `AAAA-MM-JJ` pas future, type dans `WORKOUT_TYPES` (défaut `Autre`), duration entier 1–1440, calories entier 0–10000, note ≤ 200, erreur `ValidationError` avec `err.errors`. **(5)**
16. Écris le contrôleur `getWorkouts` complet : lecture de `req.query`, filtres `type`, `date`, `from`, `to`, tri via un dictionnaire de comparateurs avec repli sur `newest`, `res.status(200).json(...)`. **(4)**
17. Écris le calcul des statistiques hebdomadaires : `weekStart` (lundi), `weekEnd` (dimanche), `weeklyMinutes`, `weeklySessions`, `minutesReached`, `sessionsReached`, `goalsMet`. **(3)**
18. Écris la fonction `request()` de `api/workouts.js` (fetch + `...options` + headers + gestion du `!response.ok`). **(2)**

---

## Partie D — Débogage (5 pts)

19. Après un POST, les objectifs hebdomadaires sont revenus à 300/5 alors que l'utilisateur avait mis 420/6. Quelle ligne est probablement fausse ? **(1)**
20. La liste affiche toujours « Chargement… » alors que l'API répond. Donne **deux causes possibles** et leur correction. **(2)**
21. Le tri `durationDesc` classe `100` avant `600`. Quelle est la cause et comment la corriger ? **(1)**
22. La barre de progression des minutes dépasse largement la largeur du panneau. Quelle ligne manque-t-il dans `StatsPanel.jsx` ? **(1)**

---

## Partie E — Explication orale (3 pts)

23. À l'oral, en 60 secondes, explique **le trajet complet** d'une requête `GET /api/workouts?type=Cardio` depuis la saisie du filtre jusqu'à l'affichage des cartes. Cite au moins 7 fichiers. **(3)**

---

## Barème récapitulatif

| Partie | Points |
|---|---|
| A. Compréhension | 10 |
| B. Prédiction | 8 |
| C. Écriture de mémoire | 14 |
| D. Débogage | 5 |
| E. Explication orale | 3 |
| **Total** | **40** |

| Score | Verdict |
|---|---|
| 35–40 | Projet maîtrisé → passer au projet suivant |
| 28–34 | Presque : relire les rubriques ratées puis retenter |
| < 28 | Recopier le projet dans `reconstruction/` en suivant `FICHES.md` §9 |

## Comment auto-évaluer sans tricher

- Note ta réponse avant d'ouvrir `CORRIGE.md`.
- Pour les questions de code : compare **l'intention**, pas les mots exacts. Une variable nommée différemment mais qui fait la même chose = réussi.
- Si tu as < 30/40 : relis uniquement les lignes du `GUIDE.md` correspondant aux questions ratées, puis refais l'examen le lendemain.
