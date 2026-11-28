// Liste des séances : filtres + grille + suppression.
// Composant « contrôlé » : sa valeur vient des props et chaque changement remonte au parent (ici lui-même).

import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import WorkoutCard from './WorkoutCard.jsx';
import { useWorkouts } from '../context/WorkoutContext.jsx';

const EMPTY_FILTERS = { type: '', date: '', from: '', to: '', sort: 'newest' };

export default function WorkoutList() {
  const { workouts, loading, error, loadWorkouts, removeWorkout } = useWorkouts();
  const [filters, setFilters] = useState(EMPTY_FILTERS);

  // useEffect = effet de bord après rendu. Il se relance quand filters change.
  useEffect(() => {
    // Debounce : on attend 250 ms après la dernière modification avant d'appeler l'API.
    const timer = setTimeout(() => loadWorkouts(filters), 250);

    // La fonction de nettoyage annule le timer si l'effet est relancé entre-temps.
    return () => clearTimeout(timer);
  }, [filters, loadWorkouts]);

  // Update immuable d'un seul champ de l'objet filters.
  function handleFilterChange(event) {
    const { name, value } = event.target;
    setFilters((prev) => ({ ...prev, [name]: value }));
  }

  function resetFilters() {
    setFilters(EMPTY_FILTERS);
  }

  async function handleDelete(id) {
    // window.confirm renvoie true ou false selon le clic de l'utilisateur.
    if (!window.confirm('Supprimer cette séance définitivement ?')) return;
    try {
      await removeWorkout(id);
    } catch (err) {
      window.alert(`Suppression impossible : ${err.message}`);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Mes séances</h1>
          <p>{workouts.length} séance{workouts.length > 1 ? 's' : ''} affichée{workouts.length > 1 ? 's' : ''}</p>
        </div>
        <Link to="/ajouter" className="btn">+ Ajouter une séance</Link>
      </div>

      <section className="filter-bar" aria-label="Filtres des séances">
        <select name="type" value={filters.type} onChange={handleFilterChange} aria-label="Filtrer par type">
          <option value="">Tous les types</option>
          <option value="Cardio">Cardio</option>
          <option value="Musculation">Musculation</option>
          <option value="Yoga">Yoga</option>
          <option value="Natation">Natation</option>
          <option value="Autre">Autre</option>
        </select>

        <input type="date" name="date" value={filters.date} onChange={handleFilterChange} aria-label="Date précise" />
        <input type="date" name="from" value={filters.from} onChange={handleFilterChange} aria-label="Depuis" />
        <input type="date" name="to" value={filters.to} onChange={handleFilterChange} aria-label="Jusqu'au" />

        <select name="sort" value={filters.sort} onChange={handleFilterChange} aria-label="Trier">
          <option value="newest">Plus récentes</option>
          <option value="oldest">Plus anciennes</option>
          <option value="durationDesc">Durée décroissante</option>
          <option value="durationAsc">Durée croissante</option>
          <option value="caloriesDesc">Calories décroissantes</option>
          <option value="caloriesAsc">Calories croissantes</option>
        </select>

        <button type="button" className="btn btn-ghost btn-small" onClick={resetFilters}>
          Réinitialiser
        </button>
      </section>

      {error && <p className="alert alert-error">{error}</p>}

      {loading ? (
        <p className="empty-state">Chargement des séances…</p>
      ) : workouts.length === 0 ? (
        <p className="empty-state">Aucune séance ne correspond à ces filtres.</p>
      ) : (
        <div className="workout-grid">
          {/* key aide React à identifier chaque carte lors des mises à jour. */}
          {workouts.map((workout) => (
            <WorkoutCard key={workout._id} workout={workout} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </>
  );
}
