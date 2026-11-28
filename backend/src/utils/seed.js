// Données de démonstration.
// seedWorkouts() est appelée au démarrage (voir config/db.js) et par "npm run seed".

import fs from 'node:fs/promises'; // pour créer le dossier data/ si on lance le seed seul
import path from 'node:path'; // pour construire le chemin du dossier
import { randomBytes } from 'node:crypto'; // génère des identifiants de 24 caractères hex
import { fileURLToPath } from 'node:url'; // reconnaissance du lancement direct du script
import {
  DATA_FILE,
  DEFAULT_GOALS,
  readStore,
  writeStore,
} from '../config/db.js';

// 5 séances de démo. offsetDays = nombre de jours avant aujourd'hui.
const DEMO_WORKOUTS = [
  { offsetDays: 0, type: 'Cardio', duration: 60, calories: 480, note: 'Course en ville, bon rythme.' },
  { offsetDays: 1, type: 'Musculation', duration: 45, calories: 320, note: 'Haut du corps : pectoraux et épaules.' },
  { offsetDays: 2, type: 'Yoga', duration: 30, calories: 120, note: 'Séance douce pour récupérer.' },
  { offsetDays: 3, type: 'Natation', duration: 75, calories: 610, note: 'Longues longueurs, technique crawl.' },
  { offsetDays: 4, type: 'Cardio', duration: 90, calories: 720, note: 'Vélo d’appartement, endurance.' },
];

// Date AAAA-MM-JJ située `days` jours avant aujourd'hui (en UTC).
function daysAgo(days) {
  const date = new Date();
  date.setUTCDate(date.getUTCDate() - days);
  return date.toISOString().slice(0, 10);
}

export async function seedWorkouts() {
  // Si le dossier n'existe pas encore (seed lancé avant le backend), on le crée.
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

  let store;
  try {
    store = await readStore();
  } catch {
    store = { workouts: [], goals: { ...DEFAULT_GOALS } };
  }

  // On ne remplit que si la base est vide : on ne remplace jamais les données de l'utilisateur.
  if (store.workouts.length > 0) return;

  const now = Date.now();
  const seeded = DEMO_WORKOUTS.map((item, index) => ({
    _id: randomBytes(12).toString('hex'), // identifiant au format MongoDB (24 hex)
    date: daysAgo(item.offsetDays),
    type: item.type,
    duration: item.duration,
    calories: item.calories,
    note: item.note,
    // décalage de 1 seconde pour que le tri "newest" garde l'ordre de la liste
    createdAt: new Date(now - index * 1000).toISOString(),
    updatedAt: new Date(now - index * 1000).toISOString(),
  }));

  // Une seule écriture : les séances ET les objectifs par défaut.
  await writeStore({ workouts: seeded, goals: { ...DEFAULT_GOALS } });
  console.log(`🌱 ${DEMO_WORKOUTS.length} séances de démonstration insérées`);
}

// Permet aussi "npm run seed" : on ne lance automatiquement que si ce fichier est le script principal.
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await seedWorkouts();
  console.log('🌱 Seed terminé.');
}
