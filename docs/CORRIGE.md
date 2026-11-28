# Corrigé — Examen Projet 07

> À n'ouvrir **qu'après** avoir tenté l'examen sans regarder le code.

---

## Partie A — Compréhension

**1.** `dotenv.config()` lit le fichier `.env` et remplit `process.env`. S'il est appelé après, `process.env.PORT` est encore vide au moment où `app.listen()` le lit, et le serveur écouterait sur le mauvais port (ici 5004).

**2.** `400 Bad Request` = la requête est mal formée (ex. id `123`, durée négative, type inconnu). `404 Not Found` = la requête est correcte mais la ressource n'existe pas (ex. `/api/workouts/<id valide mais inexistant>`).

**3.** Express exécute les middlewares dans l'ordre. Si `notFound` arrive avant les routes, il intercepte **toutes** les requêtes et renvoie 404 avant que le routeur ne soit atteint.

**4.** `asyncHandler` enveloppe un contrôleur async, attrape le rejet de sa Promise et appelle `next(err)`. Express 4 ne capture pas automatiquement les erreurs des fonctions `async` : sans ce wrapper, une erreur de validation ou de lecture de fichier resterait non gérée.

**5.** L'étalement se fait de gauche à droite : `...clean` doit venir **après** `...store.workouts[index]`, sinon les anciennes valeurs écrasent les nouvelles et la réponse contient l'ancienne séance. `updatedAt` est ajouté après pour ne pas être écrasé. `_id` et `createdAt` restent intacts car `clean` ne les contient pas.

**6.** Parce que `workouts.json` contient **deux** choses : `workouts` ET `goals`. Écrire seulement `writeWorkouts([...nouvelle séance...])` sans lire le store écraserait… ici `writeWorkouts` relit le store, mais si on écrit directement `writeStore({ workouts })` sans `goals`, les objectifs sont perdus et `readStore()` remet les valeurs par défaut 300/5. La bonne règle est : lire tout le store, modifier une propriété, réécrire tout le store.

**7.** `validDate()` vérifie la regex `AAAA-MM-JJ`, construit la date à midi UTC, puis compare `date.toISOString().slice(0, 10)` avec la chaîne fournie : si elle diffère (cas de `2026-02-31` qui devient mars), la date est refusée. Ensuite `value <= today` refuse toute date future.

**8.** `Number('')` renvoie `0`. Sans ce test, une durée vide serait acceptée comme `0` minute au lieu d'être refusée comme champ obligatoire (et le `min` de 1 ferait quand même erreur, mais avec un message moins clair). Le raisonnement est identique pour `calories`.

**9.** On prend les séances dont la date est comprise entre le lundi et le dimanche de la semaine courante (UTC), on additionne leurs minutes et on compare à `goals.minutes`, puis on compare leur nombre à `goals.sessions`. `goalsMet` est vrai seulement si les deux seuils sont atteints.

**10.** `--watch` (Node) redémarre **tout le processus** backend à chaque changement. Le HMR de Vite remplace uniquement le module modifié dans le navigateur, sans perdre l'état de l'application React.

---

## Partie B — Prédiction

**11.** Statut **400**. `validateWorkout` collecte trois erreurs et `errorHandler` concatène les messages :
`Date invalide (AAAA-MM-JJ, pas dans le futur) | La durée doit être comprise entre 1 et 1440 minutes | Les calories doivent être comprises entre 0 et 10000`
Format de réponse : `{ success: false, status: 400, message: "..." }`.

**12.** Statut **400**, message `Identifiant invalide`. `ID_PATTERN.test('123')` renvoie `false` (il faut 24 caractères hexadécimaux). Le contrôleur court-circuite avec `requireValidId()` avant la lecture du fichier, donc ce n'est pas un 404.

**13.** Deux problèmes : le frontend appelle `http://localhost:5004/api`, mais Vite écoute sur 5173 au lieu de 5176. Le backend autorise `http://localhost:5176` par défaut : le navigateur reçoit donc une erreur CORS du type `Access to fetch ... has been blocked by CORS policy`. Même en corrigeant le CORS, l'URL annoncée dans le README et le script `start.ps1` ne correspondrait plus au serveur réel.

**14.** `options` contient `method: 'POST'` et `body`. Placer `headers` avant le spread fait que le `headers` de `options` (s'il existe) écrase notre `Content-Type: application/json`. Le backend recevrait alors un corps non reconnu par `express.json()` : `req.body` serait vide et la validation renverrait 400 « La date est obligatoire ». La règle est `...options` **puis** `headers`.

---

## Partie C — Écriture de mémoire

### 15. Validation `Workout.js`

```js
export const WORKOUT_TYPES = ['Cardio', 'Musculation', 'Yoga', 'Natation', 'Autre'];

function makeValidationError(errors) {
  const error = new Error('Données invalides');
  error.name = 'ValidationError';
  error.status = 400;
  error.errors = errors;
  return error;
}

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`);
  if (Number.isNaN(date.getTime())) return false;
  if (date.toISOString().slice(0, 10) !== value) return false;
  return value <= new Date().toISOString().slice(0, 10);
}

export function validateWorkout(input, { partial = false } = {}) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const clean = {};
  const has = (name) => Object.hasOwn(source, name);

  if (!has('date')) {
    if (!partial) errors.date = { message: 'La date est obligatoire' };
  } else if (!validDate(source.date)) {
    errors.date = { message: 'Date invalide (AAAA-MM-JJ, pas dans le futur)' };
  } else {
    clean.date = source.date;
  }

  if (!has('type')) {
    if (!partial) clean.type = 'Autre';
  } else if (!WORKOUT_TYPES.includes(source.type)) {
    errors.type = { message: `Type invalide : '${source.type}'` };
  } else {
    clean.type = source.type;
  }

  if (!has('duration')) {
    if (!partial) errors.duration = { message: 'La durée est obligatoire' };
  } else {
    const duration = Number(source.duration);
    if (source.duration === '' || source.duration === null || !Number.isInteger(duration)) {
      errors.duration = { message: 'La durée doit être un nombre entier de minutes' };
    } else if (duration < 1 || duration > 1440) {
      errors.duration = { message: 'La durée doit être comprise entre 1 et 1440 minutes' };
    } else {
      clean.duration = duration;
    }
  }

  if (!has('calories')) {
    if (!partial) errors.calories = { message: 'Les calories sont obligatoires' };
  } else {
    const calories = Number(source.calories);
    if (source.calories === '' || source.calories === null || !Number.isInteger(calories)) {
      errors.calories = { message: 'Les calories doivent être un nombre entier' };
    } else if (calories < 0 || calories > 10000) {
      errors.calories = { message: 'Les calories doivent être comprises entre 0 et 10000' };
    } else {
      clean.calories = calories;
    }
  }

  if (!has('note')) {
    if (!partial) clean.note = '';
  } else if (typeof source.note !== 'string') {
    errors.note = { message: 'La note doit être une chaîne de texte' };
  } else if (source.note.trim().length > 200) {
    errors.note = { message: 'La note ne peut pas dépasser 200 caractères' };
  } else {
    clean.note = source.note.trim();
  }

  if (Object.keys(errors).length > 0) throw makeValidationError(errors);
  return clean;
}
```

### 16. Contrôleur `getWorkouts`

```js
export async function getWorkouts(req, res) {
  const { type = '', date = '', from = '', to = '', sort = 'newest' } = req.query;
  let workouts = await readWorkouts();

  if (type) workouts = workouts.filter((w) => w.type === type);
  if (date) workouts = workouts.filter((w) => w.date === date);
  if (from) workouts = workouts.filter((w) => w.date >= from);
  if (to) workouts = workouts.filter((w) => w.date <= to);

  const sorters = {
    newest: (a, b) =>
      b.date.localeCompare(a.date) || new Date(b.createdAt) - new Date(a.createdAt),
    oldest: (a, b) =>
      a.date.localeCompare(b.date) || new Date(a.createdAt) - new Date(b.createdAt),
    durationAsc: (a, b) => a.duration - b.duration,
    durationDesc: (a, b) => b.duration - a.duration,
    caloriesAsc: (a, b) => a.calories - b.calories,
    caloriesDesc: (a, b) => b.calories - a.calories,
  };
  workouts.sort(sorters[sort] || sorters.newest);

  res.status(200).json(workouts);
}
```

### 17. Statistiques hebdomadaires

```js
const weekStart = currentWeekStartISO();            // lundi UTC
const weekEnd = shiftDaysISO(weekStart, 6);         // dimanche
const weekly = workouts.filter(
  (w) => w.date >= weekStart && w.date <= weekEnd
);
const weeklyMinutes = sum(weekly, 'duration');
const weeklySessions = weekly.length;
const minutesReached = weeklyMinutes >= store.goals.minutes;
const sessionsReached = weeklySessions >= store.goals.sessions;
const goalsMet = minutesReached && sessionsReached;
```

Points clés : lundi calculé avec `getUTCDay()`, dimanche = lundi + 6 jours, comparaison de chaînes ISO, **les deux** objectifs doivent être atteints.

### 18. Fonction `request`

```js
async function request(path = '', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new Error(data?.message || `Erreur HTTP ${response.status}`);
  }

  return data;
}
```

---

## Partie D — Débogage

**19.** La ligne fautive est une écriture qui ne conserve pas les objectifs, par exemple :
```js
await writeStore({ workouts: store.workouts }); // ❌ goals perdus
```
Il faut écrire :
```js
const store = await readStore();
store.workouts.push(workout);
await writeStore(store); // ✅ workouts ET goals conservés
```
`readStore()` est ensuite obligé de remettre `DEFAULT_GOALS` (300/5) puisque le champ `goals` a disparu.

**20.** Deux causes possibles :
- `loadWorkouts` n'est pas mémoïsé avec `useCallback`. Sa référence change à chaque rendu, donc le `useEffect` de `WorkoutList` se relance immédiatement, remet `loading` à `true` en boucle. → l'entourer de `useCallback(..., [])`.
- `setLoading(false)` est placé dans le `try` après l'`await` au lieu d'être dans `finally` : en cas d'erreur, il n'est jamais exécuté. → le déplacer dans `finally`.
- (Autre cause recevable : le backend n'est pas démarré ou le port n'est pas 5004.)

**21.** Les durées ont été stockées comme chaînes directement dans le JSON. JavaScript compare alors les chaînes caractère par caractère : `'100' > '600'` est faux… plus précisément `'100' < '600'` est vrai, donc 100 arrive avant 600. Il faut stocker des nombres (passer par `validateWorkout`, qui fait `Number(...)`).

**22.** Il manque le plafonnement à 100 % :
```js
Math.min(100, Math.round((stats.weeklyMinutes / Math.max(1, stats.goals.minutes)) * 100))
```
Sans `Math.min`, si l'utilisateur dépasse son objectif (par exemple 500 min pour un objectif de 300), la barre fait 167 % et déborde du conteneur. `Math.max(1, ...)` protège aussi contre une division par zéro.

---

## Partie E — Explication orale

**23.** Trajet attendu (citation d'au moins 7 fichiers) :

1. L'utilisateur choisit « Cardio » dans `WorkoutList.jsx` → `handleFilterChange` remonte `name` et `value`.
2. `WorkoutList.jsx` met à jour `filters` → `useEffect` avec debounce 250 ms appelle `loadWorkouts(filters)` du `WorkoutContext.jsx`.
3. `WorkoutContext.jsx` passe `true` à `setLoading`, puis appelle `fetchWorkouts(params)` de `api/workouts.js`.
4. `api/workouts.js` construit `GET /api/workouts?type=Cardio&sort=newest` avec `fetch` et les headers JSON ; la base vient de `VITE_API_URL` ou de `http://localhost:5004/api`.
5. `app.js` applique `cors` (origine 5176) et `express.json()`, puis transmet à `workoutRoutes.js` monté sur `/api`.
6. `workoutRoutes.js` appelle `getWorkouts` via `asyncHandler.js`.
7. `workoutController.js` lit `workouts.json` avec `readWorkouts()`, filtre avec `filter()`, trie avec `sort()`.
8. `res.status(200).json(workouts)` renvoie le tableau.
9. `api/workouts.js` parse le JSON → `WorkoutContext.jsx` fait `setWorkouts(...)` et `setLoading(false)`.
10. `WorkoutList.jsx` se re-rend, mappe `WorkoutCard.jsx` pour afficher la grille.

Points bonus : mentionner `notFound`/`errorMiddleware.js` en fin de chaîne, le nettoyage `clearTimeout`, et le fait que `db.js` garantit la forme `{ workouts, goals }`.

---

## Barème de décision

| Score | Verdict |
|---|---|
| 35–40 | Projet maîtrisé → passer au projet suivant |
| 28–34 | Presque : relire les rubriques ratées puis retenter |
| < 28 | Recopier le projet dans `reconstruction/` en suivant `FICHES.md` §9 |
