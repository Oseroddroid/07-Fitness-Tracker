# Reconstruction à trous — Projet 07

Exercice : recopie chaque fichier dans `reconstruction/` **sans regarder le code original**.
Les trous `[...]` sont des indices. Si tu bloques, lis l'explication correspondante dans `GUIDE.md`, puis réécris.

---

## 1. Validation — `backend/src/models/Workout.js` (déjà fourni, à réécrire quand même)

```js
export const WORKOUT_TYPES = ['Cardio', 'Musculation', 'Yoga', 'Natation', 'Autre'];

function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return [...];
  const date = new Date(`${value}T12:00:00Z`); // midi UTC
  if (date.toISOString().slice(0, 10) !== value) return [...]; // refuse 2026-02-31
  return value <= new Date().toISOString().slice(0, 10);
}

export function validateWorkout(input, { partial = [...] } = {}) {
  const source = input && typeof input === 'object' ? input : [...];
  const errors = [...];
  const clean = [...];
  const has = (name) => Object.hasOwn(source, name);

  // date : obligatoire, AAAA-MM-JJ, pas future
  // type : défaut 'Autre', sinon WORKOUT_TYPES.includes(...)
  // duration : entier 1 -> 1440, attention à la chaîne vide
  // calories : entier 0 -> 10000
  // note : chaîne facultative, max 200 après trim

  if (Object.keys(errors).length > 0) {
    const error = new Error('Données invalides');
    error.name = [...];
    error.status = [...];
    error.errors = [...];
    throw error;
  }
  return [...];
}

export function validateGoals(input) {
  // même idée pour 'minutes' et 'sessions' : entiers >= 0, tous deux requis
}
```

## 2. Stockage — `backend/src/config/db.js`

```js
const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const DATA_FILE = path.resolve(currentDir, '../../data/workouts.json');
export const DEFAULT_GOALS = { minutes: [...], sessions: [...] };

function emptyStore() {
  return { workouts: [...], goals: { ...[...] } };
}

export async function readStore() {
  const parsed = JSON.parse(await fs.readFile(DATA_FILE, 'utf8'));
  return {
    workouts: Array.isArray(parsed?.workouts) ? parsed.workouts : [...],
    goals: { ...DEFAULT_GOALS, ...(parsed?.goals || [...]) },
  };
}

export async function writeGoals(goals) {
  const store = await readStore();
  store.goals = { ...store.goals, ...goals, updatedAt: new Date().toISOString() };
  await writeStore(store);
  return [...];
}
```

## 3. Contrôleur — `backend/src/controllers/workoutController.js`

```js
const ID_PATTERN = /[...]/;
const newId = () => randomBytes(12).toString('hex');

function httpError(status, message) {
  const error = new Error(message);
  error.status = [...];
  return error;
}

export async function getWorkouts(req, res) {
  const { type = '', date = '', from = '', to = '', sort = 'newest' } = [...];
  let workouts = await [...];

  if (type) workouts = workouts.filter(w => w.type === type);
  if (date) workouts = workouts.filter(w => w.date === date);
  if (from) workouts = workouts.filter(w => w.date >= [...]);
  if (to) workouts = workouts.filter(w => w.date <= [...]);

  const sorters = {
    newest: (a, b) => b.date.localeCompare(a.date) || new Date(b.createdAt) - new Date(a.createdAt),
    oldest: [...],
    durationAsc: (a, b) => a.duration - b.duration,
    durationDesc: [...],
    caloriesAsc: [...],
    caloriesDesc: [...],
  };
  workouts.sort(sorters[sort] || [...] );
  res.status(200).json(workouts);
}

export async function createWorkout(req, res) {
  const clean = validateWorkout(req.body);
  const now = new Date().toISOString();
  const workout = { _id: newId(), ...clean, createdAt: now, updatedAt: now };

  const store = await [...];          // TOUT le store, pas seulement les séances !
  store.workouts.push(workout);
  await writeStore(store);
  res.status(201).json(workout);
}

export async function updateWorkout(req, res) {
  // requireValidId + findIndex + validateWorkout(partial: true)
  // { ...ancien, ...clean, updatedAt } puis writeStore
}
```

Complète ensuite `getWorkoutById`, `deleteWorkout`, `getGoals`, `updateGoals` et `getStats`.

Pour `getStats` :

```js
const weekStart = currentWeekStartISO();           // lundi UTC
const weekEnd = shiftDaysISO(weekStart, [...] );   // dimanche
const weekly = workouts.filter(w => w.date >= weekStart && w.date <= weekEnd);
const goalsMet = weeklyMinutes >= store.goals.minutes && [...];
const byType = WORKOUT_TYPES.map(type => {
  const items = workouts.filter(w => w.type === type);
  return { type, count: items.length, minutes: sum(items, 'duration'), calories: [...] };
});
```

## 4. Middleware d'erreur — `backend/src/middleware/errorMiddleware.js`

```js
export function notFound(req, res, next) {
  const error = new Error(`Route inconnue : ${req.method} ${req.originalUrl}`);
  error.status = [...];
  next([...]);
}

export function errorHandler(err, req, res, next) {
  let status = err.status || [...];
  let message = err.message || 'Erreur serveur';

  if (err.name === 'ValidationError') { status = [...]; message = Object.values(err.errors).map(e => e.message).join(' | '); }

  res.status(status).json({ success: [...], status, message });
}
```

## 5. Application Express — `backend/src/app.js`

Ordre à respecter (écris les 7 lignes) :

```text
1. const app = express()
2. app.use(cors({ origin: 'http://localhost:5176', ... }))
3. app.use(express.json())
4. app.get('/api/health', ...)
5. app.use('/api', workoutRoutes)
6. app.use(notFound)
7. app.use(errorHandler)
```

## 6. Seed — `backend/src/utils/seed.js`

```js
const DEMO_WORKOUTS = [
  { offsetDays: 0, type: 'Cardio', duration: [...], calories: [...], note: '...' },
  // 5 séances au total
];
const seeded = DEMO_WORKOUTS.map((item, index) => ({
  _id: randomBytes(12).toString('hex'),
  date: daysAgo(item.offsetDays),
  ...item,
  createdAt: new Date(Date.now() - index * 1000).toISOString(),
  updatedAt: [...],
}));
if (store.workouts.length === 0) await writeStore({ workouts: seeded, goals: { ...[...] } });
```

## 7. Client HTTP — `frontend/src/api/workouts.js`

```js
const BASE_URL = import.meta.env.VITE_API_URL || '[...]';

async function request(path = '', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    [...options],
    headers: { 'Content-Type': 'application/json', ...(options.headers || [...]) },
  });
  const data = response.status === 204 ? null : await response.[...]();
  if (!response.ok) throw new Error(data?.[...] || `Erreur HTTP ${response.status}`);
  return data;
}

export function fetchWorkouts(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => [...])
  ).toString();
  return request(`/workouts${query ? `?${query}` : ''}`);
}
```

## 8. Contexte — `frontend/src/context/WorkoutContext.jsx`

```js
const loadWorkouts = useCallback(async (params = {}) => {
  setLoading([...]);
  setError([...]);
  try { setWorkouts(await api.fetchWorkouts(params)); }
  catch (err) { setError([...]); }
  finally { setLoading([...]); }
}, [...]);

const editWorkout = useCallback(async (id, data) => {
  const updated = await api.updateWorkout(id, data);
  setWorkouts(prev => prev.map(w => w._id === id ? [...] : w));
  await [...];                     // recalculer les statistiques
  return updated;
}, [loadStats]);

const saveGoals = useCallback(async (data) => {
  const updated = await api.updateGoals(data);
  setGoals([...]);
  await loadStats();
  return updated;
}, [loadStats]);
```

## 9. Debounce — `frontend/src/components/WorkoutList.jsx`

```js
useEffect(() => {
  const timer = setTimeout(() => [...], 250);
  return () => [...];
}, [filters, loadWorkouts]);
```

## 10. Respect des objectifs — `frontend/src/components/StatsPanel.jsx`

```jsx
<span>{stats.goalsMet ? '[...]' : '[...]'}</span>
<div className="progress-fill" style={{ width: `${Math.min(100, Math.round(
  (stats.weeklyMinutes / Math.max(1, stats.goals.minutes)) * 100
))}%` }} />
{stats.byType.map(item => <div className="type-row" key={item.[...]}>...</div>)}
```

---

## Vérification finale

Quand tu as terminé, relis `EXAMEN.md` et réponds sans regarder ni le projet original ni ta reconstruction. C'est seulement là que tu pourras considérer le projet 07 comme terminé.
