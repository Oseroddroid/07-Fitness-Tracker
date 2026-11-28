# Fiches de synthèse — Projet 07 : Fitness Tracker React + Express + JSON

## 1. Vue d'architecture

```mermaid
flowchart LR
    U[Utilisateur] -->|clic / saisie| R[React<br/>port 5176]
    R -->|fetch JSON| A[Express<br/>port 5004]
    A --> Rt[workoutRoutes]
    Rt --> C[workoutController]
    C --> V[validateWorkout<br/>validateGoals]
    V --> D[(workouts.json)]
    D -->|objet {workouts, goals}| C
    C -->|JSON| R
    R -->|setState| UI[Nouveau rendu]
```

**Les 5 couches et leur rôle :**

| Couche | Fichiers clés | Responsabilité | Ne fait PAS |
|---|---|---|---|
| Présentation | `App.jsx`, `components/` | Afficher, capturer les clics | Lire le fichier de données |
| État | `context/WorkoutContext.jsx` | Mémoriser séances, objectifs, stats, loading, erreurs | Parler HTTP directement (délégué à `api/`) |
| Client HTTP | `api/workouts.js` | Construire les requêtes `fetch` | Mettre à jour l'UI |
| API | `app.js`, `routes/`, `controllers/` | Valider, filtrer, lire/écrire le fichier | Générer du HTML |
| Données | `models/Workout.js`, `data/workouts.json` | Valider la structure et stocker | Connaître React |

## 2. Séquence d'une requête (liste filtrée)

```mermaid
sequenceDiagram
    participant H as WorkoutList.jsx
    participant C as WorkoutContext
    participant A as api/workouts.js
    participant E as Express
    participant Ctrl as getWorkouts
    participant DB as workouts.json

    H->>H: saisie dans filter-bar (debounce 250ms)
    H->>C: loadWorkouts({type:'Cardio',sort:'newest'})
    C->>C: setLoading(true)
    C->>A: fetchWorkouts(params)
    A->>E: GET /api/workouts?type=Cardio&sort=newest
    E->>E: cors + express.json + routage
    E->>Ctrl: asyncHandler(getWorkouts)
    Ctrl->>DB: readWorkouts() puis filter() + sort()
    DB-->>Ctrl: tableau de séances
    Ctrl-->>E: res.json(workouts)
    E-->>A: réponse JSON
    A-->>C: tableau
    C->>C: setWorkouts(...) + setLoading(false)
    C-->>H: nouveau rendu
    H->>H: workouts.map(WorkoutCard)
```

## 3. Modèle de données

```mermaid
erDiagram
    WORKOUT {
        String _id PK "24 caractères hex"
        String date "AAAA-MM-JJ, pas dans le futur"
        String type "enum WORKOUT_TYPES"
        Number duration "entier 1 à 1440 minutes"
        Number calories "entier 0 à 10000"
        String note "facultatif, max 200"
        String createdAt "ISO, ajouté à la création"
        String updatedAt "ISO, modifié à chaque PUT"
    }
    GOALS {
        Number minutes "entier >= 0 (défaut 300)"
        Number sessions "entier >= 0 (défaut 5)"
        String updatedAt "ISO"
    }
```

Stockage : **un seul objet JSON** dans `backend/data/workouts.json` :

```json
{
  "workouts": [ { "_id": "...", "date": "2026-11-27", "type": "Cardio", "duration": 60, "calories": 480, "note": "..." } ],
  "goals": { "minutes": 300, "sessions": 5, "updatedAt": "..." }
}
```

Le fichier est créé au premier lancement avec 5 séances de démo, puis conservé entre les redémarrages. `readStore()` garantit la forme même si le fichier est édité à la main.

## 4. Arbre des fichiers

```text
07-Fitness-Tracker/
├── README.md
├── start.ps1                       ← deux fenêtres PowerShell
├── status.ps1                      ← dépendances + ports 5004/5176
├── backend/
│   ├── package.json
│   ├── .env.example
│   ├── data/workouts.json          ← créé au 1er lancement
│   ├── server.js                   ← point d'entrée
│   └── src/
│       ├── app.js                  ← configuration Express
│       ├── config/db.js            ← lecture/écriture du fichier JSON
│       ├── models/Workout.js       ← validations séances + objectifs
│       ├── controllers/workoutController.js ← 8 actions
│       ├── routes/workoutRoutes.js ← 9 routes (health compris)
│       ├── middleware/
│       │   ├── asyncHandler.js     ← capture les erreurs async
│       │   └── errorMiddleware.js  ← 404 + erreurs JSON
│       └── utils/seed.js           ← 5 séances de démo
└── frontend/
    ├── package.json
    ├── .env.example
    ├── index.html                  ← div#root
    ├── vite.config.js              ← port 5176
    └── src/
        ├── main.jsx                ← montage React
        ├── App.jsx                 ← routes + pages
        ├── styles.css
        ├── api/workouts.js         ← fetch
        ├── context/WorkoutContext.jsx ← état global
        └── components/
            ├── Navbar.jsx
            ├── WorkoutCard.jsx
            ├── WorkoutForm.jsx
            ├── WorkoutList.jsx
            ├── GoalsPanel.jsx
            └── StatsPanel.jsx
docs/
├── GUIDE.md
├── FICHES.md
├── RECONSTRUCTION.md
├── EXAMEN.md
├── CORRIGE.md
└── ORAL.md
```

## 5. Les routes de l'API (à apprendre par cœur)

| Verbe | URL | Action | Code succès | Code d'erreur typique |
|---|---|---|---|---|
| GET | `/api/health` | Santé du service | 200 | — |
| GET | `/api/workouts` | Lister + type + date/from/to + sort | 200 | 500 |
| GET | `/api/workouts/:id` | Lire une séance | 200 | 400 (id), 404 |
| POST | `/api/workouts` | Créer | 201 | 400 (validation) |
| PUT | `/api/workouts/:id` | Modifier | 200 | 400, 404 |
| DELETE | `/api/workouts/:id` | Supprimer | 200 | 400, 404 |
| GET | `/api/goals` | Lire les objectifs | 200 | 500 |
| PUT | `/api/goals` | Modifier les objectifs | 200 | 400 (validation) |
| GET | `/api/stats` | Statistiques | 200 | 500 |

Codes HTTP utiles :

| Code | Nom | Quand ? |
|---|---|---|
| 200 | OK | Lecture ou modification réussie |
| 201 | Created | Ressource créée (POST) |
| 204 | No Content | Succès sans corps (géré dans `request()`) |
| 400 | Bad Request | Entrée invalide (id, validation) |
| 404 | Not Found | Route ou ressource introuvable |
| 500 | Internal Server Error | Erreur non prévue |

## 6. Les hooks React vus dans ce projet

| Hook | Rôle | Exemple ici |
|---|---|---|
| `useState` | Stocker une valeur locale | `workouts`, `goals`, `stats`, `filters`, `form` |
| `useEffect` | Effet après rendu | charger les séances quand `filters` change |
| `useCallback` | Mémoïser une fonction | `loadWorkouts` (évite boucle dans `WorkoutList`) |
| `useMemo` | Mémoïser une valeur calculée | l'objet `value` du contexte |
| `useContext` | Lire un contexte | `useWorkouts()` |
| `useParams` | Lire les paramètres d'URL | `:id` de `/modifier/:id` |
| `useNavigate` | Rediriger en code | retour aux séances après sauvegarde |

Règle : `useEffect` avec tableau de dépendances `[a, b]` se relance quand `a` ou `b` change.

## 7. Trois patterns à retenir

### a) Mise à jour immuable de l'état
```js
// ✅ correct
setWorkouts(prev => prev.map(w => w._id === id ? updated : w));
setWorkouts(prev => prev.filter(w => w._id !== id));
// ❌ faux
workouts.find(w => w._id === id).duration = 60; // mutation directe
```

### b) Gestion centralisée des erreurs (backend)
```js
// contrôleur : pas de try/catch, on jette
throw httpError(404, 'Séance introuvable');
// route : on enveloppe
router.get('/workouts/:id', asyncHandler(getWorkoutById));
// middleware final : une seule réponse d'erreur
app.use(errorHandler);
```

### c) Composant contrôlé (frontend)
```jsx
<input type="date" name="date" value={form.date} onChange={handleChange} />
// La valeur vient de l'état, l'état est mis à jour par l'événement.
```

## 8. Pièges classiques (et leur symptôme)

| Erreur | Symptôme | Correction |
|---|---|---|
| `dotenv.config()` après `app.listen()` | `PORT` toujours à 5004 | Appeler `config()` en premier |
| Middlewares d'erreur avant les routes | Toutes les requêtes → 404 | Les mettre en fin de `app.js` |
| `writeStore([...])` au lieu de `writeStore(store)` | Les objectifs disparaissent après un POST | Lire tout le store, modifier `store.workouts`, réécrire |
| Ordre des spreads inversé `{ ...clean, ...ancien }` | La réponse contient l'ancienne séance | Mettre `...clean` **après** `...store.workouts[index]` |
| `validateWorkout` oublié dans le PUT | Durée négative acceptée | Appeler `validateWorkout(req.body, { partial: true })` |
| Date écrite avec `new Date('2026-11-27')` | Décalage d'un jour selon le fuseau | Utiliser midi UTC / comparer les chaînes ISO |
| `useCallback` oublié sur `loadWorkouts` | Boucle de rechargement | Mémoïser la fonction |
| `useEffect` sans `clearTimeout` | Requêtes en doublon | Nettoyer le timer |
| `JSON.stringify` oublié | Backend reçoit `[object Object]` | Convertir le corps |
| `Content-Type` absent | `req.body` = `undefined` | Header + `express.json()` |
| CORS oublié | Erreur dans la console du navigateur | `app.use(cors(...))` avec origine 5176 |
| `key` manquant dans `.map()` | Warning React, UI qui clignote | `key={workout._id}` |
| Port Vite laissé à 5173 | Conflit avec le projet 01 et CORS erroné | `server.port = 5176` partout |

## 9. Méthode pour réécrire sans regarder

1. **Dessine** l'architecture sur papier (les 5 couches + le sens des flèches).
2. **Écris le modèle** `Workout.js` en premier : c'est le contrat du projet.
3. **Écris `db.js`** : `{ workouts, goals }`, `readStore`, `writeStore`, `writeGoals`.
4. **Écris les 8 contrôleurs** : CRUD, goals, stats.
5. **Écris les routes** : 9 lignes, aucune logique dedans.
6. **Écris `app.js`** en respectant l'ordre : cors → json → health → api → 404 → erreurs.
7. **Écris `server.js`** : config → await connectDB → listen.
8. **Côté frontend** : `main.jsx` → `App.jsx` → `api/workouts.js` → `WorkoutContext.jsx` → composants → CSS.
9. **Vérifie** avec `docs/EXAMEN.md` sans consulter `CORRIGE.md`.

> Astuce : si tu bloques sur une ligne, relis **l'explication** dans `GUIDE.md`, pas le code. Puis recopie de mémoire.

## 10. Vocabulaire à placer dans une explication orale

- **Persistance** : capacité à conserver les données entre deux exécutions (ici, le fichier JSON).
- **CRUD** : Create, Read, Update, Delete.
- **Middleware** : fonction qui s'exécute entre la requête et la réponse.
- **Routeur** : objet qui associe méthode HTTP + chemin à un contrôleur.
- **Debounce** : retarder l'exécution jusqu'à ce que l'activité s'arrête.
- **État contrôlé** : valeur d'un champ détenue par React, pas par le DOM.
- **Immuabilité** : remplacer l'état plutôt que le modifier sur place.
- **CORS** : mécanisme de sécurité du navigateur entre deux origines différentes.
- **Import dynamique** : `await import(...)` chargé seulement au besoin.
- **Horodatage ISO** : chaîne type `2026-11-27T10:00:00.000Z`, triable et sans ambiguïté.
