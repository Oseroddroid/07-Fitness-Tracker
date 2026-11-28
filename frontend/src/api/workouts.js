// Client HTTP : TOUTE communication avec le backend passe par ce fichier.
// Ainsi, si l'API change, on ne modifie qu'un seul endroit.

// import.meta.env lit les variables VITE_* définies dans .env.local
const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5004/api';

// Fonction centrale : elle évite de répéter fetch / gestion d'erreur partout.
async function request(path = '', options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, {
    ...options, // méthode, body...
    headers: {
      'Content-Type': 'application/json', // on envoie du JSON
      ...(options.headers || {}),
    },
  });

  // Les réponses 204 n'ont pas de corps : on ne tente pas de les parser.
  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    // Le backend renvoie { success, status, message } -> on remonte le message.
    throw new Error(data?.message || `Erreur HTTP ${response.status}`);
  }

  return data;
}

// GET /api/workouts?type=...&date=...&sort=...
export function fetchWorkouts(params = {}) {
  const query = new URLSearchParams(
    Object.entries(params).filter(([, value]) => value) // on retire les valeurs vides
  ).toString();

  return request(`/workouts${query ? `?${query}` : ''}`);
}

// GET /api/workouts/:id
export function fetchWorkout(id) {
  return request(`/workouts/${id}`);
}

// POST /api/workouts
export function createWorkout(workout) {
  return request('/workouts', { method: 'POST', body: JSON.stringify(workout) });
}

// PUT /api/workouts/:id
export function updateWorkout(id, workout) {
  return request(`/workouts/${id}`, { method: 'PUT', body: JSON.stringify(workout) });
}

// DELETE /api/workouts/:id
export function deleteWorkout(id) {
  return request(`/workouts/${id}`, { method: 'DELETE' });
}

// GET /api/goals
export function fetchGoals() {
  return request('/goals');
}

// PUT /api/goals
export function updateGoals(goals) {
  return request('/goals', { method: 'PUT', body: JSON.stringify(goals) });
}

// GET /api/stats
export function fetchStats() {
  return request('/stats');
}
