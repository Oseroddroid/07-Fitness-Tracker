// Contrôleurs = logique métier de l'API.
// Chaque fonction reçoit (req, res) et renvoie une réponse JSON.
// Les erreurs ne sont pas attrapées ici : c'est asyncHandler qui les transmet au middleware.

import { randomBytes } from 'node:crypto'; // génère des octets aléatoires (pour les identifiants)
import {
  readStore,
  readWorkouts,
  readGoals,
  writeStore,
  writeGoals,
} from '../config/db.js';
import { validateWorkout, validateGoals, WORKOUT_TYPES } from '../models/Workout.js';

// On garde le format d'un identifiant MongoDB (24 caractères hexadécimaux).
const ID_PATTERN = /^[0-9a-fA-F]{24}$/;
const newId = () => randomBytes(12).toString('hex'); // 12 octets = 24 caractères hex

// Fabrique une erreur HTTP simple (status + message), comprise par errorMiddleware.
function httpError(status, message) {
  const error = new Error(message);
  error.status = status;
  return error;
}

// Vérifie le format de l'id avant toute recherche dans le fichier.
function requireValidId(id) {
  if (!ID_PATTERN.test(id)) throw httpError(400, 'Identifiant invalide');
}

// Date du jour au format AAAA-MM-JJ, en UTC (même convention que Workout.js).
function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

// Ajoute ou retire un nombre de jours à une date AAAA-MM-JJ, sans fuseau local.
function shiftDaysISO(iso, days) {
  const date = new Date(`${iso}T12:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

// Lundi de la semaine courante (UTC) : sert à calculer le respect des objectifs.
function currentWeekStartISO() {
  const now = new Date();
  const day = now.getUTCDay(); // 0 = dimanche, 1 = lundi, ...
  const offset = day === 0 ? 6 : day - 1; // jours écoulés depuis lundi
  const monday = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - offset)
  );
  return monday.toISOString().slice(0, 10);
}

// Additionne une propriété numérique sur une liste de séances.
function sum(items, field) {
  return items.reduce((total, item) => total + item[field], 0);
}

// GET /api/workouts -> liste avec filtres type/date/période et tri.
export async function getWorkouts(req, res) {
  // req.query contient les paramètres après "?" : ?type=Cardio&sort=durationDesc
  const { type = '', date = '', from = '', to = '', sort = 'newest' } = req.query;
  let workouts = await readWorkouts();

  // Filtre exact sur le type de séance.
  if (type) {
    workouts = workouts.filter((workout) => workout.type === type);
  }

  // Filtre sur une date précise (AAAA-MM-JJ).
  if (date) {
    workouts = workouts.filter((workout) => workout.date === date);
  }

  // Filtre sur une période : les dates sont des chaînes ISO, donc la comparaison lexicale fonctionne.
  if (from) {
    workouts = workouts.filter((workout) => workout.date >= from);
  }
  if (to) {
    workouts = workouts.filter((workout) => workout.date <= to);
  }

  // On transforme un mot lisible en fonction de comparaison pour Array.sort().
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
  workouts.sort(sorters[sort] || sorters.newest); // valeur par défaut sécurisée

  res.status(200).json(workouts);
}

// GET /api/workouts/:id -> une séance
export async function getWorkoutById(req, res) {
  const { id } = req.params;
  requireValidId(id);

  const workouts = await readWorkouts();
  const workout = workouts.find((item) => item._id === id);
  if (!workout) throw httpError(404, 'Séance introuvable');

  res.status(200).json(workout);
}

// POST /api/workouts -> création (req.body vient de express.json())
export async function createWorkout(req, res) {
  const clean = validateWorkout(req.body); // lève une ValidationError si une règle est violée
  const now = new Date().toISOString();

  const workout = {
    _id: newId(),
    ...clean, // étale les champs validés (date, type, duration, calories, note)
    createdAt: now,
    updatedAt: now,
  };

  const store = await readStore(); // on lit TOUT le stockage pour ne pas écraser les objectifs
  store.workouts.push(workout);
  await writeStore(store);

  res.status(201).json(workout); // 201 = Created
}

// PUT /api/workouts/:id -> mise à jour partielle
export async function updateWorkout(req, res) {
  const { id } = req.params;
  requireValidId(id);

  const store = await readStore();
  const index = store.workouts.findIndex((item) => item._id === id);
  if (index === -1) throw httpError(404, 'Séance introuvable');

  const clean = validateWorkout(req.body, { partial: true });
  // L'ordre de l'étalement est important : clean écrase les anciennes valeurs,
  // mais _id et createdAt restent intacts puisqu'ils ne sont pas dans clean.
  const updated = {
    ...store.workouts[index],
    ...clean,
    updatedAt: new Date().toISOString(),
  };

  store.workouts[index] = updated;
  await writeStore(store);

  res.status(200).json(updated);
}

// DELETE /api/workouts/:id -> suppression
export async function deleteWorkout(req, res) {
  const { id } = req.params;
  requireValidId(id);

  const store = await readStore();
  const index = store.workouts.findIndex((item) => item._id === id);
  if (index === -1) throw httpError(404, 'Séance introuvable');

  store.workouts.splice(index, 1); // retire 1 élément à la position index
  await writeStore(store);

  res.status(200).json({ success: true, id });
}

// GET /api/goals -> objectifs hebdomadaires
export async function getGoals(req, res) {
  res.status(200).json(await readGoals());
}

// PUT /api/goals -> mise à jour des objectifs (minutes et séances par semaine)
export async function updateGoals(req, res) {
  const clean = validateGoals(req.body);
  const goals = await writeGoals(clean); // writeGoals ajoute updatedAt
  res.status(200).json(goals);
}

// GET /api/stats -> tableau de bord
export async function getStats(req, res) {
  const store = await readStore();
  const workouts = store.workouts;

  // Totaux sur TOUTES les séances enregistrées.
  const totalMinutes = sum(workouts, 'duration');
  const totalCalories = sum(workouts, 'calories');

  // Semaine courante (lundi -> dimanche, en UTC).
  const weekStart = currentWeekStartISO();
  const weekEnd = shiftDaysISO(weekStart, 6);
  const weekly = workouts.filter(
    (workout) => workout.date >= weekStart && workout.date <= weekEnd
  );
  const weeklyMinutes = sum(weekly, 'duration');
  const weeklySessions = weekly.length;
  const minutesReached = weeklyMinutes >= store.goals.minutes;
  const sessionsReached = weeklySessions >= store.goals.sessions;

  // Répartition par type : on parcourt la liste fermée du modèle, même si un type a 0 séance.
  const byType = WORKOUT_TYPES.map((type) => {
    const items = workouts.filter((workout) => workout.type === type);
    return {
      type,
      count: items.length,
      minutes: sum(items, 'duration'),
      calories: sum(items, 'calories'),
    };
  });

  res.status(200).json({
    totalMinutes,
    totalCalories,
    workoutCount: workouts.length,
    goals: store.goals,
    weekStart,
    weekEnd,
    weeklyMinutes,
    weeklySessions,
    minutesReached,
    sessionsReached,
    goalsMet: minutesReached && sessionsReached,
    byType,
  });
}
