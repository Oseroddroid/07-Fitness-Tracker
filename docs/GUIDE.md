# Guide ligne par ligne — Projet 07 : Fitness Tracker (React + Express + JSON)

> Objectif : après avoir lu ce guide, tu dois pouvoir refermer le fichier et **réécrire le projet** puis expliquer chaque instruction à l'oral.
> Convention utilisée dans les tableaux : `Code` = la ligne exacte, `Explication` = ce qu'elle fait et **pourquoi elle est là**.
> Ce guide couvre **tous les fichiers**, qu'ils aient été fournis au départ ou créés ensuite.

---

## 0. Comprendre le flux complet avant de lire le code

```text
Navigateur (React, port 5176)
   │  fetch("http://localhost:5004/api/workouts?type=Cardio")
   ▼
Express (port 5004) → app.js → workoutRoutes.js → workoutController.js → workouts.json
   ▲                                                          │
   └──────────────────── JSON ─────────────────────────────────┘
```

Ordre d'exécution d'une requête `GET /api/workouts` :

1. `server.js` a préparé `backend/data/workouts.json` puis démarré Express sur 5004.
2. `app.js` applique **cors**, puis **express.json()**, puis cherche une route.
3. `app.use('/api', workoutRoutes)` transmet la suite à `workoutRoutes.js`.
4. `router.route('/workouts').get(asyncHandler(getWorkouts))` appelle le contrôleur.
5. `getWorkouts()` lit le stockage, filtre avec `filter()`, trie avec `sort()`.
6. Le tableau JSON repasse par `res.json()` → `fetch()` → `setWorkouts()` dans React.
7. React recalcule le rendu et affiche les cartes de `WorkoutList.jsx`.

**Règle d'or :** le frontend ne touche JAMAIS au fichier de données. Il ne parle qu'à l'API HTTP.

---

# PARTIE BACKEND — FICHIERS FOURNIS

## `backend/package.json`

| Code | Explication |
|---|---|
| `"name": "fitness-tracker-backend"` | Nom du paquet backend. |
| `"type": "module"` | Active les `import`/`export` natifs de Node. Sans ça, il faudrait `require()`. |
| `"dev": "node --watch server.js"` | `--watch` redémarre le serveur à chaque modification de fichier backend. |
| `"start": "node server.js"` | Démarrage simple, sans surveillance des fichiers. |
| `"seed": "node src/utils/seed.js"` | Permet de remplir la base manuellement avec `npm run seed`. |
| `"express": "^4.21.2"` | Serveur HTTP + routage + middlewares. Le `^` autorise les mises à jour mineures. |
| `"cors": "^2.8.5"` | Autorise le navigateur à appeler un autre port (5176 → 5004). |
| `"dotenv": "^16.6.1"` | Lit le `.env` et injecte les valeurs dans `process.env`. |
| `"engines": { "node": ">=20" }` | Documente la version minimale de Node requise (top-level `await` compris). |

> Il n'y a **que 3 dépendances**. `fs`, `path`, `url` et `crypto` sont intégrés à Node : rien à installer, aucun binaire, aucun MongoDB.

## `backend/.env.example`

| Code | Explication |
|---|---|
| `# Copie ce fichier vers ".env"...` | Le vrai `.env` n'est pas versionné ; on fournit seulement un modèle. |
| `PORT=5004` | Port d'écoute du backend (5001 est utilisé par le projet 01). |
| `CORS_ORIGIN=http://localhost:5176` | Origine autorisée par CORS : l'URL du frontend Vite. |
| `backend/data/workouts.json` | Chemin du stockage : 5 séances de démo + objectifs au premier lancement. |
| `# Il n'y a aucune base de données à installer.` | Rappel : on utilise un simple fichier JSON. |

## `backend/server.js`

| Code | Explication |
|---|---|
| `import dotenv from 'dotenv'` | Importe la librairie de lecture du fichier `.env`. |
| `import app from './src/app.js'` | Récupère l'application Express déjà configurée. Cette séparation permet de tester `app` sans ouvrir de port. |
| `import { connectDB } from './src/config/db.js'` | Importe la fonction d'ouverture du stockage JSON. |
| `dotenv.config()` | **Doit être appelé avant** de lire `process.env`, sinon les valeurs ne sont pas encore chargées. |
| `const PORT = process.env.PORT \|\| 5004` | Prend la valeur du `.env`, sinon 5004. `\|\|` = « ou » logique avec valeur de repli. |
| `await connectDB()` | Bloque le démarrage jusqu'à ce que le fichier de données soit prêt et rempli. `await` en haut de module exige `type: module`. |
| `app.listen(PORT, () => {...})` | Ouvre le port HTTP et exécute le callback une fois le serveur prêt. |
| `console.log(...)` | Confirmation visuelle dans le terminal (indispensable en développement). |

## `backend/src/app.js`

| Code | Explication |
|---|---|
| `import express from 'express'` | Importe le framework. |
| `import cors from 'cors'` | Importe le middleware CORS. |
| `import workoutRoutes from './routes/workoutRoutes.js'` | Importe le routeur (fichier créé ensuite). |
| `import { notFound, errorHandler } from './middleware/errorMiddleware.js'` | Importe les deux middlewares de fin de chaîne (fichier créé ensuite). |
| `const app = express()` | Crée l'application : une fonction middleware que l'on configure avec `.use()`. |
| `app.use(cors({...}))` | Ajoute les en-têtes `Access-Control-Allow-Origin` nécessaires au navigateur. Sans ça : erreur « CORS policy ». |
| `origin: process.env.CORS_ORIGIN \|\| 'http://localhost:5176'` | Origine autorisée, avec repli sur le port Vite du projet. |
| `methods: ['GET', 'POST', 'PUT', 'DELETE']` | Liste des verbes HTTP autorisés depuis le frontend. |
| `allowedHeaders: ['Content-Type']` | Autorise l'en-tête utilisé par `fetch` pour envoyer du JSON. |
| `app.use(express.json())` | Lit le corps de la requête, parse le JSON et remplit `req.body`. |
| `app.get('/api/health', ...)` | Route de santé : retourne `{ ok: true, service: 'fitness-api' }`. |
| `res.status(200).json({...})` | Code 200 + réponse JSON. `.json()` pose aussi le header `Content-Type`. |
| `app.use('/api', workoutRoutes)` | **Montage** : toutes les routes du routeur sont préfixées par `/api` (donc `/api/workouts`, `/api/goals`, `/api/stats`). |
| `app.use(notFound)` | Après toutes les routes : si rien n'a répondu, on fabrique une erreur 404. |
| `app.use(errorHandler)` | Attrape toutes les erreurs transmises avec `next(err)` et renvoie un JSON propre. |
| `export default app` | Rend l'app importable par `server.js`. |

⚠️ **Ordre crucial** : si `notFound` était placé avant les routes, *toutes* les requêtes donneraient 404.

## `backend/src/config/db.js`

| Code | Explication |
|---|---|
| `import fs from 'node:fs/promises'` | API fichiers de Node, version Promise : toutes les méthodes sont `async`. Préfixe `node:` = module intégré. |
| `import path from 'node:path'` | Construit un chemin compatible avec tous les systèmes. |
| `import { fileURLToPath } from 'node:url'` | Transforme `import.meta.url` (une URL) en chemin disque. |
| `const currentDir = path.dirname(fileURLToPath(import.meta.url))` | En module ES, `__dirname` n'existe pas : on le recalcule. Ici = `backend/src/config`. |
| `export const DATA_FILE = path.resolve(currentDir, '../../data/workouts.json')` | `..` deux fois remonte dans `backend/`, puis on descend dans `data/`. `path.resolve` donne un chemin absolu. |
| `export const DEFAULT_GOALS = { minutes: 300, sessions: 5 }` | Objectifs par défaut : 300 minutes et 5 séances par semaine. |
| `function emptyStore()` | Fabrique `{ workouts: [], goals: {...} }` : une seule structure pour toutes les données. |
| `await fs.mkdir(path.dirname(DATA_FILE), { recursive: true })` | Crée le dossier `data/` s'il manque. `recursive` évite une erreur s'il existe déjà (équivalent de `mkdir -p`). |
| `try { await fs.access(DATA_FILE) } catch { ... }` | `access()` réussit si le fichier existe ; sinon elle jette une erreur qu'on attrape pour le créer. |
| `await writeStore(emptyStore())` | Premier lancement : on écrit un stockage vide. Le seed ajoutera les séances de démo. |
| `const { seedWorkouts } = await import('../utils/seed.js')` | **Import dynamique** : on charge le seed seulement ici, ce qui évite un cycle `db.js → seed.js → db.js`. |
| `await seedWorkouts()` | Remplit le fichier avec 5 séances s'il est vide. |
| `export async function readStore()` | Lit le texte avec `fs.readFile`, parse avec `JSON.parse`. |
| `workouts: Array.isArray(parsed?.workouts) ? parsed.workouts : []` | Garde-fou : si le champ manque ou n'est pas un tableau, on repart d'un tableau vide. `?.` = optional chaining. |
| `goals: { ...DEFAULT_GOALS, ...(parsed?.goals || {}) }` | Fusion : les valeurs du fichier écrasent les défauts, mais les champs absents gardent leur défaut. |
| `readWorkouts()` / `readGoals()` | Raccourcis : `(await readStore()).workouts` et `.goals`. |
| `export async function writeStore(store)` | `JSON.stringify(store, null, 2)` formate en texte indenté, puis on écrase tout le fichier. |
| `writeWorkouts(workouts)` | Lit le stockage, remplace seulement `workouts`, puis réécrit (les objectifs sont conservés). |
| `writeGoals(goals)` | Lit le stockage, fusionne les objectifs, ajoute `updatedAt`, réécrit et renvoie les objectifs. |
| `disconnectDB()` | Rien à fermer : un fichier n'a pas de connexion à libérer (contrairement à MongoDB). |

## `backend/src/models/Workout.js`

| Code | Explication |
|---|---|
| `export const WORKOUT_TYPES = ['Cardio', ...]` | Liste fermée. `export` permet de la réutiliser (contrôleur et seed). Elle garantit l'intégrité des données. |
| `function makeValidationError(errors)` | Fabrique une erreur avec `name = 'ValidationError'` et `status = 400` : c'est le format reconnu par `errorMiddleware`. |
| `error.errors = errors` | Objet `{ champ: { message } }` ; le middleware en extrait tous les messages. |
| `function validDate(value)` | Vérifie qu'une date est au format `AAAA-MM-JJ`, réelle et pas dans le futur. |
| `/^\d{4}-\d{2}-\d{2}$/.test(value)` | Regex : exactement 4 chiffres, 2 chiffres, 2 chiffres séparés par des tirets. |
| `new Date(\`${value}T12:00:00Z\`)` | Midi UTC : évite qu'un fuseau horaire décale la date d'un jour. |
| `date.toISOString().slice(0, 10) !== value` | Compare la date reconstruite : refuse par exemple `2026-02-31` (qui deviendrait mars). |
| `return value <= today` | Comparaison lexicale de chaînes ISO : interdit les dates futures. |
| `validateWorkout(input, { partial = false } = {})` | Valide et nettoie les données. `partial: true` = PUT, on ne vérifie que les champs envoyés. |
| `const source = input && typeof input === 'object' ? input : {}` | Protection : si `req.body` est absent ou n'est pas un objet, on part de `{}` au lieu de planter. |
| `const errors = {}` / `const clean = {}` | On collecte toutes les erreurs, et on construit un objet propre. |
| `const has = (name) => Object.hasOwn(source, name)` | Distingue « champ absent » de « champ présent mais vide ». |
| `clean.type = 'Autre'` | Ex-`default` : valeur utilisée si le type est absent en création. |
| `WORKOUT_TYPES.includes(source.type)` | Ex-`enum` : la valeur doit appartenir à la liste. |
| `Number(source.duration)` puis `Number.isInteger` | Conversion + entier : un formulaire envoie `"45"` (chaîne), on veut `45` (nombre). |
| `source.duration === ''` | `Number('')` vaut 0 : il faut tester la chaîne vide avant, sinon une durée vide passerait. |
| `duration < 1 \|\| duration > 1440` | Ex-`min`/`max` : 1 minute minimum, 1440 minutes (24 h) maximum. |
| `calories < 0 \|\| calories > 10000` | Bornes de l'énergie : positif ou nul, 10 000 au maximum. |
| `clean.note = source.note.trim()` | `trim()` supprime les espaces parasites ; max 200 caractères. |
| `throw makeValidationError(errors)` | S'il y a au moins une erreur, on jette : `asyncHandler` s'en charge. |
| `return clean` | Renvoie uniquement les champs autorisés et nettoyés — les champs injectés par un attaquant sont écartés. |
| `validateGoals(input)` | Même principe pour `minutes` et `sessions` : entiers ≥ 0, tous deux obligatoires. |
| `for (const field of ['minutes', 'sessions'])` | Boucle pour éviter de duplication les deux règles quasi identiques. |

Les horodatages `createdAt` et `updatedAt` ne sont pas générés ici : c'est le contrôleur qui les ajoute à l'écriture (ex-`timestamps`).

---

# PARTIE BACKEND — FICHIERS CRÉÉS

## `backend/src/middleware/asyncHandler.js`

| Code | Explication |
|---|---|
| `export const asyncHandler = (fn) => (req, res, next) => {...}` | Fonction d'ordre supérieur : elle reçoit un contrôleur et retourne un middleware Express. |
| `Promise.resolve(fn(req, res, next))` | Appelle le contrôleur et normalise le résultat en Promise (même s'il n'est pas async). |
| `.catch(next)` | En cas d'erreur, on la transmet à Express. C'est ce qui déclenche `errorHandler`. |
| Pourquoi ? | Express 4 ne capture **pas** les erreurs des fonctions `async` : sans ce wrapper, une erreur de validation ou de lecture de fichier ferait planter le serveur. |

## `backend/src/middleware/errorMiddleware.js`

| Code | Explication |
|---|---|
| `export function notFound(req, res, next)` | Middleware classique à 3 paramètres. |
| `` new Error(`Route inconnue : ${req.method} ${req.originalUrl}`) `` | Template literal : on inclut la méthode et l'URL dans le message. |
| `error.status = 404` | On attache le code HTTP à l'erreur. |
| `next(error)` | Passer une erreur à `next()` dit à Express : « va au middleware d'erreur suivant ». |
| `export function errorHandler(err, req, res, next)` | **4 paramètres** : c'est ainsi qu'Express reconnaît un gestionnaire d'erreur. `next` est inutilisé mais obligatoire. |
| `console.error('❌ Erreur API :', err.message)` | Trace dans le terminal pour debogger. |
| `let status = err.status \|\| 500` | Statut attaché par `notFound` ou par `httpError()`, sinon 500 par défaut. |
| `if (err.name === 'ValidationError')` | Cas de `models/Workout.js` : champ invalide → 400. |
| `Object.values(err.errors).map((e) => e.message).join(' \| ')` | `err.errors` est un objet ; on prend ses valeurs, puis les messages, puis on les concatène. |
| `res.status(status).json({ success: false, status, message })` | Format de réponse d'erreur **identique partout** : le frontend peut toujours lire `message`. |

## `backend/src/routes/workoutRoutes.js`

| Code | Explication |
|---|---|
| `import express from 'express'` | Import du framework. |
| `import { getWorkouts, getWorkoutById, ... } from '../controllers/workoutController.js'` | Import des 8 contrôleurs. |
| `import { asyncHandler } from '../middleware/asyncHandler.js'` | Import du wrapper. |
| `const router = express.Router()` | Crée un mini-routeur indépendant. |
| `router.route('/workouts').get(...).post(...)` | Chaînage : même URL `/workouts`, deux verbes différents. |
| `.route('/workouts/:id')` | Même logique pour une séance précise. `:id` sera disponible dans `req.params.id`. |
| `router.route('/goals').get(...).put(...)` | Lecture et mise à jour des objectifs. |
| `router.get('/stats', asyncHandler(getStats))` | Statistiques du tableau de bord. |
| `export default router` | `app.js` le monte sur `/api`. |

Tableau final des routes :

| Méthode | URL | Contrôleur | Succès |
|---|---|---|---|
| GET | `/api/workouts` | `getWorkouts` | 200 + tableau |
| GET | `/api/workouts/:id` | `getWorkoutById` | 200 + séance |
| POST | `/api/workouts` | `createWorkout` | 201 + séance créée |
| PUT | `/api/workouts/:id` | `updateWorkout` | 200 + séance modifiée |
| DELETE | `/api/workouts/:id` | `deleteWorkout` | 200 + `{ success, id }` |
| GET | `/api/goals` | `getGoals` | 200 + objectifs |
| PUT | `/api/goals` | `updateGoals` | 200 + objectifs à jour |
| GET | `/api/stats` | `getStats` | 200 + statistiques |

## `backend/src/controllers/workoutController.js`

| Code | Explication |
|---|---|
| `import { randomBytes } from 'node:crypto'` | Module intégré : génère des octets aléatoires pour les identifiants. |
| `import { readStore, readWorkouts, readGoals, writeStore, writeGoals } from '../config/db.js'` | Accès au fichier JSON. |
| `import { validateWorkout, validateGoals, WORKOUT_TYPES } from '../models/Workout.js'` | Contrat de validation et liste fermée des types. |
| `const ID_PATTERN = /^[0-9a-fA-F]{24}$/` | On garde le format d'un ObjectId MongoDB (24 hex) pour que le frontend n'ait rien à changer. |
| `const newId = () => randomBytes(12).toString('hex')` | 12 octets = 24 caractères hexadécimaux. |
| `function httpError(status, message)` | Fabrique `{ status, message }` ; `errorMiddleware` produit la réponse JSON. |
| `function requireValidId(id)` | Ex-`ObjectId.isValid()` : un id mal formé donne 400 avant toute lecture du fichier. |
| `function todayISO()` | Date du jour `AAAA-MM-JJ` en UTC, même convention que le modèle. |
| `function shiftDaysISO(iso, days)` | Ajoute des jours avec `setUTCDate` : sert à calculer la fin de semaine. |
| `function currentWeekStartISO()` | Calcule le lundi de la semaine courante : dimanche = offset 6, lundi = offset 0. |
| `function sum(items, field)` | `reduce` générique pour additionner minutes, calories, etc. |
| `const { type = '', date = '', from = '', to = '', sort = 'newest' } = req.query` | Destructuration avec valeurs par défaut : `req.query` vient de l'URL. |
| `if (type) workouts = workouts.filter(...)` | Filtre d'égalité exact, ajouté seulement si un type est choisi. |
| `if (date) ...` / `if (from) ...` / `if (to) ...` | Filtre sur un jour ou une période. Les chaînes `AAAA-MM-JJ` se comparent correctement avec `>=` et `<=`. |
| `const sorters = {...}` | Dictionnaire de fonctions de comparaison pour `Array.sort()` (ex-`sortMap`). |
| `b.date.localeCompare(a.date) \|\| new Date(b.createdAt) - new Date(a.createdAt)` | Tri « plus récent d'abord » ; `\|\|` sert de départage si deux séances ont la même date. |
| `workouts.sort(sorters[sort] \|\| sorters.newest)` | Repli sécurisé si `sort` contient une valeur inconnue. |
| `res.status(200).json(workouts)` | Renvoie le tableau au client. |
| `const { id } = req.params` | Lit le segment dynamique de l'URL `/api/workouts/:id`. |
| `const workout = workouts.find(item => item._id === id)` | Parcourt le tableau et renvoie la première séance correspondante. |
| `if (!workout) throw httpError(404, 'Séance introuvable')` | 404 = ressource introuvable (différent de 400 = requête mal formée). |
| `const clean = validateWorkout(req.body)` | Lève une `ValidationError` si une règle n'est pas respectée (ex-validation Mongoose). |
| `const now = new Date().toISOString()` | Horodatage ISO utilisé pour `createdAt` et `updatedAt` (ex-`timestamps`). |
| `_id: newId()` | Identifiant unique au même format qu'avant. |
| `...clean` | Spread : étale les champs validés dans l'objet. |
| `const store = await readStore()` puis `store.workouts.push(workout)` | On lit **tout** le stockage pour ne pas écraser les objectifs lors de l'écriture. |
| `await writeStore(store)` | Réécrit tout le fichier avec la nouvelle version. |
| `res.status(201).json(workout)` | 201 = Created (code correct après un POST). |
| `store.workouts.findIndex(item => item._id === id)` | Renvoie la position de l'élément, ou `-1` s'il n'existe pas. |
| `validateWorkout(req.body, { partial: true })` | Ex-`runValidators` : on valide seulement les champs envoyés. |
| `const updated = { ...store.workouts[index], ...clean, updatedAt: ... }` | L'ordre compte : `clean` écrase les anciennes valeurs, mais `_id` et `createdAt` sont préservés. Ex-`new: true`. |
| `store.workouts.splice(index, 1)` | Retire 1 élément à la position `index` (ex-`findByIdAndDelete`). |
| `res.status(200).json({ success: true, id })` | Confirmation simple que le frontend peut ignorer ou afficher. |
| `export async function getGoals(req, res)` | Renvoie les objectifs lus dans le fichier. |
| `const clean = validateGoals(req.body)` | Contrôle que `minutes` et `sessions` sont des entiers ≥ 0. |
| `const goals = await writeGoals(clean)` | `writeGoals` fusionne, ajoute `updatedAt`, réécrit et renvoie les objectifs. |
| `const weekly = workouts.filter(w => w.date >= weekStart && w.date <= weekEnd)` | Séances de la semaine courante, pour le respect des objectifs. |
| `const minutesReached = weeklyMinutes >= store.goals.minutes` | Comparaison avec l'objectif minutes. |
| `const sessionsReached = weeklySessions >= store.goals.sessions` | Comparaison avec l'objectif séances. |
| `goalsMet: minutesReached && sessionsReached` | Les deux conditions doivent être vraies. |
| `const byType = WORKOUT_TYPES.map(...)` | Répartition : pour chaque type connu, compte + minutes + calories. Même un type à 0 est renvoyé. |
| `res.status(200).json({ totalMinutes, totalCalories, workoutCount, ... })` | Objet unique facile à consommer par `StatsPanel.jsx`. |

**À retenir :** les contrôleurs ne font **jamais** de `try/catch`. C'est `asyncHandler` qui s'en charge.

## `backend/src/utils/seed.js`

| Code | Explication |
|---|---|
| `import fs from 'node:fs/promises'` | Pour créer le dossier `data/` si on lance `npm run seed` avant le backend. |
| `import path from 'node:path'` | Pour obtenir le dossier parent de `DATA_FILE`. |
| `import { randomBytes } from 'node:crypto'` | Génère les identifiants des séances de démo. |
| `import { fileURLToPath } from 'node:url'` | Sert à détecter un lancement direct du script. |
| `import { DATA_FILE, DEFAULT_GOALS, readStore, writeStore } from '../config/db.js'` | Lit/écrit le stockage via la couche dédiée. |
| `const DEMO_WORKOUTS = [...]` | Tableau de 5 objets respectant le contrat (types compris dans `WORKOUT_TYPES`). |
| `offsetDays` | Nombre de jours avant aujourd'hui : les dates de démo sont toujours récentes. |
| `function daysAgo(days)` | Calcule une date `AAAA-MM-JJ` en UTC avec `setUTCDate`. |
| `await fs.mkdir(path.dirname(DATA_FILE), { recursive: true })` | Sécurité pour le lancement direct du seed. |
| `try { store = await readStore() } catch { store = ... }` | Si le fichier n'existe pas encore, on part de zéro. |
| `if (store.workouts.length > 0) return` | **Garde-fou** : on ne remplace jamais les données existantes. |
| `DEMO_WORKOUTS.map((item, index) => ({ _id: ..., ... }))` | Construit les 5 séances complètes avec id, date et horodatages. |
| `new Date(now - index * 1000).toISOString()` | Décalage d'une seconde : le tri « newest » garde l'ordre de la liste. |
| `await writeStore({ workouts: seeded, goals: { ...DEFAULT_GOALS } })` | Une seule écriture pour les séances **et** les objectifs par défaut. |
| `if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))` | Vrai seulement si le fichier est lancé directement (pas importé par `db.js`). |
| `await seedWorkouts()` | Rend `npm run seed` réellement utile. |

---

# PARTIE FRONTEND

## `frontend/package.json`

| Code | Explication |
|---|---|
| `"dev": "vite"` | Lance le serveur de développement avec Fast Refresh. |
| `"build": "vite build"` | Génère le dossier `dist/` optimisé pour la production. |
| `"react": "^18.3.1"` | Bibliothèque UI. |
| `"react-dom": "^18.3.1"` | Pont entre React et le DOM du navigateur. |
| `"react-router-dom": "^6.30.1"` | Routage côté client (URLs sans rechargement). |
| `"vite": "^6.3.5"` | Bundler moderne : il sert les fichiers et compile le JSX. |
| `"@vitejs/plugin-react": "^4.7.0"` | Plugin qui active JSX + HMR dans Vite. |

## `frontend/.env.example`

| Code | Explication |
|---|---|
| `VITE_API_URL=http://localhost:5004/api` | Adresse de base de l'API. Copier vers `.env.local` pour surcharger. Le préfixe `VITE_` est obligatoire pour être exposé au navigateur. |

## `frontend/index.html`

| Code | Explication |
|---|---|
| `<html lang="fr">` | Langue déclarée pour l'accessibilité et les moteurs de recherche. |
| `<meta charset="UTF-8" />` | Encodage des caractères (accents compris). |
| `<meta name="viewport" ...>` | Indispensable pour que la mise en page soit correcte sur mobile. |
| `<meta name="description" ...>` | Description courte de l'application. |
| `<div id="root"></div>` | **Point de montage** : React va injecter toute l'application ici. |
| `<script type="module" src="/src/main.jsx">` | `type="module"` autorise les `import` et charge Vite. |

## `frontend/vite.config.js`

| Code | Explication |
|---|---|
| `import { defineConfig } from 'vite'` | Helper qui fournit l'auto-complétion et la validation de la config. |
| `import react from '@vitejs/plugin-react'` | Import du plugin React. |
| `plugins: [react()]` | Active la transformation JSX et le rechargement à chaud. |
| `server.port = 5176` | Port de cette application ; il doit correspondre à `CORS_ORIGIN` du backend. |
| `server.open = false` | Évite d'ouvrir automatiquement un navigateur (pratique en terminal). |

## `frontend/src/main.jsx`

| Code | Explication |
|---|---|
| `import React from 'react'` | Nécessaire pour `<React.StrictMode>`. |
| `import ReactDOM from 'react-dom/client'` | API React 18 (remplace l'ancien `react-dom`). |
| `import { BrowserRouter } from 'react-router-dom'` | Fournit le contexte de routage à toute l'application. |
| `import App from './App.jsx'` | Composant racine. |
| `import { WorkoutProvider } from './context/WorkoutContext.jsx'` | Fournit le state global. |
| `import './styles.css'` | Import du CSS : Vite l'injecte dans la page. |
| `ReactDOM.createRoot(document.getElementById('root'))` | Sélectionne le `<div id="root">` et crée une racine React. |
| `.render(<React.StrictMode>...</React.StrictMode>)` | StrictMode active des contrôles en dev (effets appelés deux fois, détection d'effets de bord). |
| `<BrowserRouter>` | Doit entourer tous les composants qui utilisent `Link`, `useParams`, etc. |
| `<WorkoutProvider>` | Doit entourer tous les composants qui utilisent `useWorkouts()`. |

**Ordre des fournisseurs** : `BrowserRouter` → `WorkoutProvider` → `App`. L'ordre n'est pas crucial ici, mais les deux doivent être **au-dessus** de `App`.

## `frontend/src/App.jsx`

| Code | Explication |
|---|---|
| `import { useEffect, useState } from 'react'` | Hooks utilisés par la page d'édition. |
| `import { Routes, Route, Link, useNavigate, useParams } ...` | `Routes`/`Route` = correspondance URL→page ; `Link` = lien interne ; `useNavigate` = redirection ; `useParams` = lecture de `:id`. |
| `import Navbar / StatsPanel / WorkoutList / WorkoutForm / GoalsPanel` | Les composants communs et les pages fonctionnelles. |
| `import { fetchWorkout } from './api/workouts.js'` | Chargement de la séance à éditer. |
| `import { useWorkouts } from './context/WorkoutContext.jsx'` | Accès aux actions du contexte. |
| `function Dashboard()` | Page d'accueil :Hero + `StatsPanel`. |
| `<section className="hero">` | Bloc d'introduction avec deux liens d'action. |
| `function AddPage()` | Page de création ; `addWorkout(values)` puis `navigate('/seances')`. |
| `function EditPage()` | Page d'édition ; charge la séance par `id` puis pré-remplit le formulaire. |
| `let cancelled = false` | Drapeau local à l'effet : évite de modifier l'état si on quitte la page avant la fin. |
| `return () => { cancelled = true }` | Fonction de nettoyage de l'effet. |
| `key={id \|\| 'new'}` | Force un nouveau montage du formulaire si on change de séance sans quitter la page. |
| `function GoalsPage()` | Page des objectifs ; délègue tout à `GoalsPanel`. |
| `<Route path="/" element={<Dashboard />} />` | Page d'accueil. |
| `<Route path="/seances" element={<WorkoutList />} />` | Liste filtrable des séances. |
| `<Route path="/ajouter" element={<AddPage />} />` | Création. |
| `<Route path="/modifier/:id" element={<EditPage />} />` | Édition avec identifiant dynamique. |
| `<Route path="/objectifs" element={<GoalsPage />} />` | Objectifs hebdomadaires. |
| `<Route path="*" element={<NotFound />} />` | `*` = joker : toute URL non reconnue. |
| `<footer className="footer">` | Pied de page commun. |

## `frontend/src/api/workouts.js`

| Code | Explication |
|---|---|
| `import.meta.env.VITE_API_URL` | Variables d'environnement exposées par Vite au navigateur (préfixe `VITE_` obligatoire). |
| `\|\| 'http://localhost:5004/api'` | Repli si aucune variable n'est définie : base demandée pour ce projet. |
| `async function request(path = '', options = {})` | Paramètres par défaut : on peut appeler `request()` sans rien. |
| `await fetch(\`\${BASE_URL}\${path}\`, {...})` | Concaténation de l'URL de base et du chemin. |
| `...options` | Spread : on récupère `method`, `body` etc. |
| `'Content-Type': 'application/json'` | Indique au serveur que le corps est du JSON. |
| `...(options.headers \|\| {})` | Spread des en-têtes éventuels, avec `\|\| {}` pour éviter `undefined`. |
| **`...options` AVANT `headers`** | Ordre important : sinon un `headers` de `options` écraserait notre Content-Type. |
| `response.status === 204 ? null : await response.json()` | Pas de corps à parser sur un 204 No Content. |
| `if (!response.ok)` | `ok` vaut `false` pour tout statut ≥ 400. |
| `throw new Error(data?.message \|\| ...)` | `?.` = optional chaining : évite une erreur si `data` est `null`. |
| `new URLSearchParams(Object.entries(params).filter(([, value]) => value))` | Transforme `{type:'Cardio', date:''}` en `type=Cardio` en ignorant les valeurs vides. |
| `fetchWorkouts / fetchWorkout / createWorkout / updateWorkout / deleteWorkout` | Une fonction par endpoint CRUD. |
| `fetchGoals / updateGoals / fetchStats` | Les trois endpoints spécifiques du projet. |
| `JSON.stringify(workout)` | Convertit l'objet JS en chaîne JSON pour le corps de la requête. |

## `frontend/src/context/WorkoutContext.jsx`

| Code | Explication |
|---|---|
| `createContext(null)` | Crée le contexte. `null` permet de détecter un composant utilisé hors du provider. |
| `export function WorkoutProvider({ children })` | `children` = tous les composants enveloppés. |
| `useState([])` / `useState(null)` / `useState(true)` / `useState('')` | Quatre états locaux : séances, objectifs, stats, chargement, erreur. |
| `useCallback(async (params = {}) => {...}, [])` | Mémoïse `loadBooks`… ici `loadWorkouts` : sa référence reste stable, sinon le `useEffect` de `WorkoutList` tournerait en boucle. |
| `setLoading(true); setError('')` | On remet l'état à zéro avant chaque chargement. |
| `setWorkouts(await api.fetchWorkouts(params))` | On attend la réponse puis on remplace le tableau. |
| `catch (err) { setError(err.message) }` | On affiche le message d'erreur du backend. |
| `finally { setLoading(false) }` | Exécuté dans tous les cas : essential pour ne pas rester sur « Chargement… ». |
| `loadGoals` / `loadStats` | Deux fonctions mémoïsées qui remplissent les états `goals` et `stats`. |
| `addWorkout` | Crée la séance puis recharge les stats. On ne modifie pas la liste : le filtre courant peut exclure la nouvelle séance. |
| `editWorkout` | `setWorkouts(prev => prev.map(w => w._id === id ? updated : w))` : remplace uniquement la séance concernée. |
| `removeWorkout` | `setWorkouts(prev => prev.filter(w => w._id !== id))` : retire la séance supprimée. |
| `saveGoals` | Met `goals` dans l'état puis recalcule les stats (le backend a déjà écrit le fichier). |
| **`Immuabilité`** | On ne fait jamais `workouts.push()` : React détecte les changements par référence. |
| `useMemo(() => ({...}), [workouts, goals, stats, loading, error, ...])` | Évite de recréer l'objet `value` à chaque rendu. |
| `<WorkoutContext.Provider value={value}>` | Rend `value` accessible à tous les descendants. |
| `useContext(WorkoutContext)` | Hook de lecture du contexte. |
| `if (!ctx) throw new Error(...)` | Erreur explicite si on oublie le provider : beaucoup plus simple à débogger qu'un `undefined`. |

## `frontend/src/components/Navbar.jsx`

| Code | Explication |
|---|---|
| `import { Link, NavLink }` | `Link` = navigation sans rechargement ; `NavLink` = `Link` + état actif. |
| `<Link to="/" className="brand">` | Retour au tableau de bord. |
| `className={({ isActive }) => (isActive ? 'active' : '')}` | `NavLink` passe un objet avec `isActive` : on choisit la classe CSS en conséquence. |
| `end` sur le `NavLink` de `/` | Sans `end`, le lien serait actif sur **toutes** les URLs commençant par `/`. |
| `<NavLink to="/ajouter" className="btn btn-small ...">` | Bouton d'ajout toujours visible. |

## `frontend/src/components/WorkoutCard.jsx`

| Code | Explication |
|---|---|
| `function formatDate(value)` | Convertit `AAAA-MM-JJ` en date lisible française. |
| `new Date(\`${value}T12:00:00\`)` | Midi local : évite le décalage de fuseau d'une date à minuit. |
| `toLocaleDateString('fr-FR', {...})` | Format « 27 nov. 2026 » avec day/month/year. |
| `const icon = { Cardio: '🏃', ... }[workout.type] \|\| '✨'` | Dictionnaire type → emoji, avec repli. |
| `{ workout, onDelete }` | Reçoit une séance et éventuellement une fonction de suppression. |
| `{workout.note && <p className="note">...}` | Rendu conditionnel court-circuit : la note n'apparaît que si elle existe. |
| `<Link to={`/modifier/${workout._id}`}>` | URL dynamique construite avec un template literal. |
| `onClick={() => onDelete(workout._id)}` | Flèche pour **ne pas appeler** la fonction immédiatement : on crée un callback. |

## `frontend/src/components/WorkoutForm.jsx`

| Code | Explication |
|---|---|
| `const WORKOUT_TYPES = [...]` | Même liste que `models/Workout.js` côté backend (duplication volontaire ici, à mutualiser plus tard). |
| `const todayISO = () => ...` | Date du jour au format attendu par l'API ; sert de borne « pas dans le futur ». |
| `const EMPTY_FORM = {...}` | Valeurs initiales : date du jour, type Cardio, le reste vide. |
| `useState(() => ({ ...EMPTY_FORM, ...(initialValues \|\| {}) }))` | Initialiseur paresseux. Le spread de `initialValues` écrase les valeurs vides en mode édition. |
| `const [errors, setErrors] = useState({})` | Objet `{ champ: message }`. |
| `const [busy, setBusy] = useState(false)` | Empêche les doubles soumissions. |
| `const { name, value } = event.target` | Gestion générique : un seul `handleChange` pour 5 champs. |
| `setForm((prev) => ({ ...prev, [name]: value }))` | `[name]` = **clé calculée** : la propriété porte le nom du champ. |
| `function validate()` | Renvoie un objet d'erreurs. Objet vide = tout est valide. |
| `form.date > today` | Comparaison lexicale : refuse une date future. |
| `Number(form.duration)` + `Number.isInteger` | Les inputs `type="number"` renvoient encore des **chaînes** : on convertit puis on vérifie. |
| `form.note.length > 200` | Même limite que le backend (cohérence des messages). |
| `event.preventDefault()` | Empêche le navigateur de recharger la page (comportement par défaut d'un formulaire). |
| `if (Object.keys(found).length > 0) return` | Arrêt immédiat si des erreurs existent. |
| `await onSubmit({ ...form, duration: Number(...), calories: Number(...) })` | On envoie des **nombres** au backend, pas des chaînes. |
| `catch (err) { setErrors({ submit: err.message }) }` | Erreur API (ex. validation du backend) affichée en bas du formulaire. |
| `function Field({...})` déclaré **hors** de `WorkoutForm` | Factorise le markup d'un champ. S'il était déclaré à l'intérieur, React le recréerait à chaque frappe → l'input serait démonté et perdrait le focus. |
| `{children \|\| <input ... />}` | Si on fournit un enfant (`select`, `textarea`), on l'utilise ; sinon un `input` standard. |
| `noValidate` | Désactive la validation HTML native pour utiliser la nôtre (messages cohérents avec le backend). |
| `disabled={busy}` | Bouton désactivé pendant la requête. |

## `frontend/src/components/WorkoutList.jsx`

| Code | Explication |
|---|---|
| `const EMPTY_FILTERS = {...}` | Valeurs neutres : chaînes vides (ignorées par le backend) et tri `newest`. |
| `useState(EMPTY_FILTERS)` | Un seul objet d'état pour les 5 filtres. |
| `useEffect(() => {...}, [filters, loadWorkouts])` | Se relance à chaque changement de `filters` ou de `loadWorkouts`. |
| `setTimeout(() => loadWorkouts(filters), 250)` | **Debounce** : on attend la fin de la saisie avant d'appeler l'API. |
| `return () => clearTimeout(timer)` | Nettoyage : annule le timer précédent et évite les appels en doublon. |
| `handleFilterChange(event)` | `name` de l'input = clé de l'objet `filters`. |
| `setFilters(prev => ({ ...prev, [name]: value }))` | Met à jour un seul champ sans écraser les autres. |
| `resetFilters()` | Réaffiche toutes les séances. |
| `window.confirm(...)` | Dialogue natif Oui/Annulé avant suppression. |
| `<input type="date" name="from" ...>` / `to` | Période : le backend compare les chaînes ISO. |
| `loading ? ... : workouts.length === 0 ? ... : ...` | Trois états d'affichage : chargement / vide / grille. |
| `workouts.map(w => <WorkoutCard key={w._id} ...>)` | Transformation du tableau en JSX. |
| `${workouts.length > 1 ? 's' : ''}` | Pluriel simple (concaténation conditionnelle). |

## `frontend/src/components/GoalsPanel.jsx`

| Code | Explication |
|---|---|
| `const { goals, loadGoals, saveGoals } = useWorkouts()` | On consomme uniquement ce dont le panneau a besoin. |
| `const [form, setForm] = useState({ minutes: '', sessions: '' })` | État local du formulaire (chaînes, car les inputs renvoient des chaînes). |
| `useEffect(() => { if (!goals) loadGoals() }, [goals, loadGoals])` | Charge les objectifs s'ils ne sont pas encore connus. |
| `useEffect(() => { if (goals) setForm({...}) }, [goals])` | Synchronise les champs quand les objectifs arrivent ou changent. |
| `handleChange(event)` | Mise à jour immuable avec clé calculée. |
| `await saveGoals({ minutes: Number(...), sessions: Number(...) })` | Conversion explicite avant envoi au backend. |
| `setMessage('Objectifs enregistrés ✔')` | Retour visuel immédiat. |
| `className={message.includes('enregistrés') ? 'alert alert-success' : 'alert alert-error'}` | Choix de la couleur selon le contenu du message. |
| `disabled={busy}` | Empêche les doubles envois. |

## `frontend/src/components/StatsPanel.jsx`

| Code | Explication |
|---|---|
| `const { stats, goals, loadStats, loadGoals } = useWorkouts()` | Consommation du contexte. |
| `useEffect(() => { loadStats(); loadGoals(); }, [loadStats, loadGoals])` | Demande les deux ressources au montage. Les fonctions sont mémoïsées, donc pas de boucle. |
| `if (!stats) return <p className="empty-state">...` | **Retour anticipé** : on sort avant le reste du composant. |
| `Math.max(1, ...stats.byType.map(item => item.minutes))` | Référence pour les barres ; le `1` évite une division par zéro si tout est à 0. |
| `<div className="stat-grid">` | Quatre cartes : minutes, calories, séances, objectifs atteints. |
| `{stats.goalsMet ? 'Oui' : 'Non'}` | Affichage lisible du booléen calculé côté backend. |
| `Math.min(100, Math.round((stats.weeklyMinutes / Math.max(1, stats.goals.minutes)) * 100))` | Largeur en % de la barre de progression, plafonnée à 100. |
| `style={{ width: \`${...}%\` }}` | Style inline : la valeur dépend des données, on ne peut pas la mettre dans le CSS. |
| `stats.byType.map(item => <div className="type-row" key={item.type}>...)` | Répartition par type, avec `key` obligatoire pour les listes React. |
| `{goals && <p className="panel-foot">...}` | Rendu conditionnel : le rappel des objectifs n'apparaît que s'ils sont chargés. |
| `<Link to="/objectifs" ...>` | Accès direct à la modification des objectifs. |

## `frontend/src/styles.css` (par blocs)

| Bloc | Explication |
|---|---|
| `:root { --bg: ...; --accent: #14805e; ... }` | Variables CSS : changer une couleur ici la change partout. Thème vert sport. |
| `* { box-sizing: border-box }` | Le `padding` compte dans la largeur : les grilles débordent moins. |
| `.container { width: min(1120px, 92%); margin-inline: auto; }` | Largeur max 1120px, 92% sur petit écran, centré automatiquement. |
| `.app-shell { display: flex; flex-direction: column; min-height: 100vh }` | Permet au footer de rester en bas même si la page est courte. |
| `main.container { flex: 1 }` | Le main occupe toute la hauteur disponible. |
| `.navbar { position: sticky; top: 0 }` | Barre fixée en haut lors du scroll. |
| `.btn:hover { transform: translateY(-1px) }` | Micro-animation au survol. |
| `.btn:disabled { cursor: not-allowed }` | Signal visuel pendant l'enregistrement. |
| `.hero { background: linear-gradient(...) }` | Bandeau d'accueil en dégradé vert clair. |
| `.filter-bar { display: grid; grid-template-columns: ... }` | Cinq contrôles + bouton sur une même ligne en grand écran. |
| `.workout-grid { grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)) }` | Grille responsive : autant de colonnes que possible, chaque carte ≥ 240px. |
| `.card-icon { display: grid; place-items: center }` | Centre l'emoji du type de séance. |
| `.note { margin-top: auto }` | Pousse la note en bas de la carte (flex column). |
| `.field { display: grid; gap: .35rem }` | Label au-dessus du champ, espacement régulier. |
| `.stat-grid { grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)) }` | Cartes de statistiques adaptatives. |
| `.progress-bar, .type-bar { height: 10px; border-radius: 999px; overflow: hidden }` | Rail des barres de progression. |
| `.progress-fill, .type-fill { height: 100%; background: var(--accent) }` | Remplissage coloré, largeur définie en JSX. |
| `@media (max-width: 900px) { ... }` | Deux colonnes pour les filtres, une seule pour les stats. |
| `@media (max-width: 520px) { ... }` | Sur mobile : une seule colonne partout. |

---

# RACINE DU PROJET

## `README.md`

| Bloc | Explication |
|---|---|
| `# Projet 07 — Fitness Tracker` | Présentation : ajout, modification, suppression, filtres, objectifs, statistiques. |
| `⚠️ Il faut garder DEUX terminaux...` | Prévient l'erreur `ERR_CONNECTION_REFUSED` si un serveur est fermé. |
| Ports 5004 / 5176 | Évite les conflits avec le projet 01 (5001 / 5173). |
| `npm config set registry ...` | Astuce réseau pour accélérer `npm install` sur cette machine. |
| `cd backend; npm install; npm run dev` | Commandes du terminal 1, avec rappel du stockage JSON. |
| `cd frontend; npm install; npm run dev` | Commandes du terminal 2. |
| `.\status.ps1` / `.\start.ps1` | Scripts Windows pratiques. |
| Tableau des routes | Récapitulatif des 9 endpoints (health inclus). |
| Tableau des docs | Rôle des six documents pédagogiques. |
| Parcours recommandé | De la lecture des fiches à l'examen, puis projet suivant. |

## `start.ps1`

| Code | Explication |
|---|---|
| `# Lance les DEUX serveurs...` | Commentaire d'intention et condition d'utilisation. |
| `$root = $PSScriptRoot` | Dossier du script, quelle que soit la console depuis laquelle il est lancé. |
| `$backendCmd = "cd '$root\backend'; npm run dev"` | Commande du terminal backend ; les guillemets gèrent les espaces du chemin. |
| `$frontendCmd = "cd '$root\frontend'; npm run dev"` | Commande du terminal frontend. |
| `Start-Process powershell -ArgumentList '-NoExit', '-Command', $backendCmd -WindowTitle 'API - port 5004'` | Ouvre une fenêtre séparée qui reste ouverte après le lancement. |
| `Start-Process ... -WindowTitle 'Vite - port 5176'` | Deuxième fenêtre pour Vite. |
| `Write-Host ... -ForegroundColor Green` | Confirmation et URL à ouvrir. |

## `status.ps1`

| Code | Explication |
|---|---|
| `$root = $PSScriptRoot` | Dossier du script. |
| `$backendCheck = @('express', 'cors', 'dotenv')` | Dépendances backend à vérifier. |
| `$frontendCheck = @('vite', 'react', 'react-dom', 'react-router-dom')` | Dépendances frontend à vérifier. |
| `foreach ($check in @(@('backend', ...), @('frontend', ...)))` | Boucle sur les deux projets. |
| `Test-Path (Join-Path $root "$projet\node_modules\$module\package.json")` | Présence réelle du paquet dans `node_modules`. |
| `$manquants += $module` | Collecte des paquets absents. |
| `Write-Host ... -ForegroundColor Yellow` | Message d'alerte si quelque chose manque. |
| `Get-NetTCPConnection -State Listen ... Where-Object { $_.LocalPort -in @(5004, 5176) }` | Vérifie que les deux ports sont bien en écoute. |
| `Get-Process node` | Liste les processus Node actifs avec PID, CPU et heure de démarrage. |

---

## Checklist « je sais réécrire le projet »

Coche chaque item sans regarder le code :

- [ ] Je sais pourquoi `dotenv.config()` doit être appelé avant `app.listen()`.
- [ ] Je sais expliquer la différence entre `400`, `404` et `500`.
- [ ] Je sais filtrer (`filter`) et trier (`sort`) un tableau de séances.
- [ ] Je sais pourquoi on lit **tout** le stockage avant d'écrire (pour garder les objectifs).
- [ ] Je sais expliquer l'ordre des spreads dans `{ ...ancien, ...clean, updatedAt }`.
- [ ] Je sais pourquoi `asyncHandler` existe (Express 4).
- [ ] Je sais calculer une semaine courante (lundi → dimanche) et un respect d'objectifs.
- [ ] Je sais expliquer le chemin d'une requête du navigateur jusqu'à `workouts.json`.
- [ ] Je sais différencier `useState`, `useEffect`, `useCallback`, `useMemo` et `useContext`.
- [ ] Je sais expliquer le debounce et la fonction de nettoyage de `useEffect`.
- [ ] Je sais pourquoi on ne modifie jamais un état avec `push()`.
- [ ] Je sais expliquer `data?.message` et l'ordre de `...options` / `headers` dans `fetch`.

Si un item coince → relis la ligne correspondante dans le tableau, puis recopie le fichier **de mémoire** dans un dossier `reconstruction/`.
