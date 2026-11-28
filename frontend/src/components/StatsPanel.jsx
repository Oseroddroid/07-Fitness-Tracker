// Tableau de bord : statistiques globales, semaine en cours et répartition par type.

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { useWorkouts } from '../context/WorkoutContext.jsx';

export default function StatsPanel() {
  const { stats, goals, loadStats, loadGoals } = useWorkouts();

  // Au montage, on demande les deux ressources au backend.
  useEffect(() => {
    loadStats();
    loadGoals();
  }, [loadStats, loadGoals]);

  if (!stats) return <p className="empty-state">Chargement des statistiques…</p>;

  // La barre la plus longue sert de référence (100 %) pour les proportions.
  const maxMinutes = Math.max(1, ...stats.byType.map((item) => item.minutes));

  return (
    <section className="stats-section">
      <div className="stat-grid">
        <article className="stat-card">
          <span className="stat-icon">⏱</span>
          <span className="stat-value">{stats.totalMinutes}</span>
          <span className="stat-label">minutes au total</span>
        </article>
        <article className="stat-card">
          <span className="stat-icon">🔥</span>
          <span className="stat-value">{stats.totalCalories}</span>
          <span className="stat-label">calories brûlées</span>
        </article>
        <article className="stat-card">
          <span className="stat-icon">🏅</span>
          <span className="stat-value">{stats.workoutCount}</span>
          <span className="stat-label">séances enregistrées</span>
        </article>
        <article className="stat-card">
          <span className="stat-icon">🎯</span>
          <span className="stat-value">{stats.goalsMet ? 'Oui' : 'Non'}</span>
          <span className="stat-label">objectifs atteints cette semaine</span>
        </article>
      </div>

      <div className="stats-columns">
        <article className="panel">
          <h2>Cette semaine</h2>
          <p className="panel-subtitle">
            Du {stats.weekStart} au {stats.weekEnd}
          </p>

          <div className="progress-row">
            <div className="progress-label">
              <span>Minutes</span>
              <span>{stats.weeklyMinutes} / {stats.goals.minutes} min</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(100, Math.round((stats.weeklyMinutes / Math.max(1, stats.goals.minutes)) * 100))}%` }}
              />
            </div>
          </div>

          <div className="progress-row">
            <div className="progress-label">
              <span>Séances</span>
              <span>{stats.weeklySessions} / {stats.goals.sessions}</span>
            </div>
            <div className="progress-bar">
              <div
                className="progress-fill"
                style={{ width: `${Math.min(100, Math.round((stats.weeklySessions / Math.max(1, stats.goals.sessions)) * 100))}%` }}
              />
            </div>
          </div>

          <Link to="/objectifs" className="btn btn-outline btn-small">Modifier les objectifs</Link>
        </article>

        <article className="panel">
          <h2>Répartition par type</h2>
          <p className="panel-subtitle">Minutes cumulées par type de séance</p>
          <div className="by-type">
            {stats.byType.map((item) => (
              <div className="type-row" key={item.type}>
                <div className="type-label">
                  <span>{item.type}</span>
                  <span>{item.minutes} min · {item.count} séance{item.count > 1 ? 's' : ''}</span>
                </div>
                <div className="type-bar">
                  <div
                    className="type-fill"
                    style={{ width: `${Math.round((item.minutes / maxMinutes) * 100)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
          {goals && <p className="panel-foot">Objectif actuel : {goals.minutes} min / {goals.sessions} séances par semaine.</p>}
        </article>
      </div>
    </section>
  );
}
