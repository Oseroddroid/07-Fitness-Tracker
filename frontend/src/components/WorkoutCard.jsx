// Carte affichant une séance dans la grille du catalogue.

import { Link } from 'react-router-dom';

// Formate "2026-11-27" en date lisible en français, sans décalage de fuseau.
function formatDate(value) {
  return new Date(`${value}T12:00:00`).toLocaleDateString('fr-FR', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export default function WorkoutCard({ workout, onDelete }) {
  const icon = {
    Cardio: '🏃',
    Musculation: '🏋️',
    Yoga: '🧘',
    Natation: '🏊',
    Autre: '✨',
  }[workout.type] || '✨';

  return (
    <article className="workout-card">
      <div className="card-icon" aria-hidden="true">{icon}</div>

      <div className="workout-card-body">
        <span className="badge">{workout.type}</span>
        <h3>{formatDate(workout.date)}</h3>

        <div className="workout-meta">
          <span>⏱ {workout.duration} min</span>
          <span>🔥 {workout.calories} kcal</span>
        </div>

        {workout.note && <p className="note">{workout.note}</p>}

        <div className="card-actions">
          <Link to={`/modifier/${workout._id}`} className="btn btn-outline btn-small">
            Modifier
          </Link>
          {onDelete && (
            <button
              type="button"
              className="btn btn-danger btn-small"
              onClick={() => onDelete(workout._id)}
            >
              Supprimer
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
