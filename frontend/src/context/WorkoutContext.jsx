// État global : évite de propager des props dans tous les composants.
// Pour un projet de ce niveau, le Context API suffit largement (pas besoin de Redux).

import { createContext, useCallback, useContext, useMemo, useState } from 'react';
import * as api from '../api/workouts';

// createContext(null) : valeur par défaut null -> permet de détecter un mauvais usage.
const WorkoutContext = createContext(null);

export function WorkoutProvider({ children }) {
  const [workouts, setWorkouts] = useState([]); // tableau des séances affichées
  const [goals, setGoals] = useState(null); // objectifs hebdomadaires
  const [stats, setStats] = useState(null); // statistiques du tableau de bord
  const [loading, setLoading] = useState(true); // état de chargement de la liste
  const [error, setError] = useState(''); // message d'erreur éventuel

  // useCallback mémoïse la fonction : sa référence ne change pas à chaque render.
  const loadWorkouts = useCallback(async (params = {}) => {
    setLoading(true);
    setError('');
    try {
      setWorkouts(await api.fetchWorkouts(params));
    } catch (err) {
      setError(err.message);
    } finally {
      // finally s'exécute dans TOUS les cas (succès ou erreur).
      setLoading(false);
    }
  }, []);

  const loadGoals = useCallback(async () => {
    try {
      setGoals(await api.fetchGoals());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  const loadStats = useCallback(async () => {
    try {
      setStats(await api.fetchStats());
    } catch (err) {
      setError(err.message);
    }
  }, []);

  // Après création, on ne remplace pas la liste : le filtre courant peut exclure la nouvelle séance.
  // On met seulement les statistiques à jour. La liste se rechargera à l'arrivée sur /seances.
  const addWorkout = useCallback(
    async (data) => {
      const created = await api.createWorkout(data);
      await loadStats();
      return created;
    },
    [loadStats]
  );

  // map() remplace uniquement la séance modifiée (immuabilité = on ne mute pas l'état).
  const editWorkout = useCallback(
    async (id, data) => {
      const updated = await api.updateWorkout(id, data);
      setWorkouts((prev) => prev.map((workout) => (workout._id === id ? updated : workout)));
      await loadStats();
      return updated;
    },
    [loadStats]
  );

  // filter() retire la séance supprimée.
  const removeWorkout = useCallback(
    async (id) => {
      await api.deleteWorkout(id);
      setWorkouts((prev) => prev.filter((workout) => workout._id !== id));
      await loadStats();
    },
    [loadStats]
  );

  // Les objectifs sont mis à jour dans l'état puis les stats sont recalculées côté API.
  const saveGoals = useCallback(
    async (data) => {
      const updated = await api.updateGoals(data);
      setGoals(updated);
      await loadStats();
      return updated;
    },
    [loadStats]
  );

  // useMemo évite de recréer l'objet de valeur à chaque rendu du provider.
  const value = useMemo(
    () => ({
      workouts,
      goals,
      stats,
      loading,
      error,
      loadWorkouts,
      loadGoals,
      loadStats,
      addWorkout,
      editWorkout,
      removeWorkout,
      saveGoals,
    }),
    [
      workouts,
      goals,
      stats,
      loading,
      error,
      loadWorkouts,
      loadGoals,
      loadStats,
      addWorkout,
      editWorkout,
      removeWorkout,
      saveGoals,
    ]
  );

  return <WorkoutContext.Provider value={value}>{children}</WorkoutContext.Provider>;
}

// Hook personnalisé : raccourci pour consommer le contexte.
export function useWorkouts() {
  const ctx = useContext(WorkoutContext);
  if (!ctx) throw new Error('useWorkouts doit être utilisé à l’intérieur de <WorkoutProvider>');
  return ctx;
}
