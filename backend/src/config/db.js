// Accès à la « base de données ».
// Ici la base est simplement un fichier JSON : backend/data/workouts.json.
// Aucun serveur à installer, aucun binaire à télécharger : Node sait lire/écrire des fichiers.

import fs from 'node:fs/promises'; // version Promise de l'API fichiers de Node
import path from 'node:path'; // pour construire un chemin propre
import { fileURLToPath } from 'node:url'; // pour transformer l'URL du module en chemin disque

// Dans un module ES, __dirname n'existe pas. On le reconstruit à partir de import.meta.url.
// Depuis src/config/ : remonter de deux dossiers donne la racine de backend/.
const currentDir = path.dirname(fileURLToPath(import.meta.url));
export const DATA_FILE = path.resolve(currentDir, '../../data/workouts.json');

// Valeur de repli pour les objectifs hebdomadaires.
export const DEFAULT_GOALS = { minutes: 300, sessions: 5 };

// Structure minimale d'un stockage valide.
function emptyStore() {
  return { workouts: [], goals: { ...DEFAULT_GOALS } };
}

export async function connectDB() {
  // recursive: true crée le dossier data/ s'il n'existe pas encore (comme mkdir -p).
  await fs.mkdir(path.dirname(DATA_FILE), { recursive: true });

  try {
    await fs.access(DATA_FILE); // access() réussit si le fichier existe, sinon il jette une erreur.
  } catch {
    // Première exécution : on crée un stockage vide. Le seed ajoutera les séances de démo.
    await writeStore(emptyStore());
  }

  // Import dynamique : on ne charge seed.js qu'ici, au moment voulu.
  // Cela évite un cycle d'imports (db.js -> seed.js -> db.js).
  const { seedWorkouts } = await import('../utils/seed.js');
  await seedWorkouts();

  console.log('✅ Stockage JSON prêt :', DATA_FILE);
}

// Lit le fichier et garantit la forme { workouts: [], goals: {...} }
// même si le fichier a été écrit à la main ou provient d'une ancienne version.
export async function readStore() {
  const raw = await fs.readFile(DATA_FILE, 'utf8'); // lit le fichier en texte
  const parsed = JSON.parse(raw); // transforme le texte en objet JavaScript
  return {
    workouts: Array.isArray(parsed?.workouts) ? parsed.workouts : [],
    goals: { ...DEFAULT_GOALS, ...(parsed?.goals || {}) },
  };
}

// Raccourcis utilisés par les contrôleurs.
export async function readWorkouts() {
  return (await readStore()).workouts;
}

export async function readGoals() {
  return (await readStore()).goals;
}

// Écrit TOUT le stockage d'un seul coup : une seule source de vérité.
export async function writeStore(store) {
  // null = pas de remplacement de valeurs ; 2 = indentation de 2 espaces (fichier lisible).
  const text = JSON.stringify(store, null, 2) + '\n';
  await fs.writeFile(DATA_FILE, text, 'utf8'); // écrase tout le fichier
}

export async function writeWorkouts(workouts) {
  const store = await readStore();
  store.workouts = workouts;
  await writeStore(store);
}

export async function writeGoals(goals) {
  const store = await readStore();
  store.goals = { ...store.goals, ...goals, updatedAt: new Date().toISOString() };
  await writeStore(store);
  return store.goals;
}

export async function disconnectDB() {
  // Rien à fermer : contrairement à MongoDB, un fichier n'a pas de connexion à libérer.
}
