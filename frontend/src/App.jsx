// Routeur principal : associe une URL à une page.
// Les petites pages sont définies ici pour garder l'arborescence demandée.

import { useEffect, useState } from 'react';
import { Routes, Route, Link, useNavigate, useParams } from 'react-router-dom';
import Navbar from './components/Navbar.jsx';
import StatsPanel from './components/StatsPanel.jsx';
import WorkoutList from './components/WorkoutList.jsx';
import WorkoutForm from './components/WorkoutForm.jsx';
import GoalsPanel from './components/GoalsPanel.jsx';
import { fetchWorkout } from './api/workouts.js';
import { useWorkouts } from './context/WorkoutContext.jsx';

// Page d'accueil : le tableau de bord se charge lui-même via le contexte.
function Dashboard() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1>Tableau de bord</h1>
          <p>Vue d'ensemble de vos séances et de vos objectifs hebdomadaires.</p>
        </div>
      </div>

      <section className="hero">
        <div>
          <h2>Chaque séance compte 💪</h2>
          <p>Enregistrez vos efforts, suivez vos progrès et ajustez vos objectifs.</p>
        </div>
        <div className="hero-actions">
          <Link to="/ajouter" className="btn">+ Ajouter une séance</Link>
          <Link to="/seances" className="btn btn-outline">Voir les séances</Link>
        </div>
      </section>

      <StatsPanel />
    </>
  );
}

// Page de création : le formulaire est partagé avec l'édition.
function AddPage() {
  const navigate = useNavigate();
  const { addWorkout } = useWorkouts();

  async function handleSubmit(values) {
    await addWorkout(values);
    navigate('/seances'); // retour à la liste une fois l'API OK
  }

  return (
    <div className="form-page">
      <h1>Ajouter une séance</h1>
      <p className="form-subtitle">Renseignez les informations de votre séance du jour.</p>
      <WorkoutForm submitLabel="Enregistrer la séance" onSubmit={handleSubmit} />
    </div>
  );
}

// Page d'édition : on charge la séance par son id puis on pré-remplit le formulaire.
function EditPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { editWorkout } = useWorkouts();
  const [initialValues, setInitialValues] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false; // évite de modifier l'état si on quitte la page avant la fin

    fetchWorkout(id)
      .then((data) => {
        if (!cancelled) setInitialValues(data);
      })
      .catch((err) => {
        if (!cancelled) setLoadError(err.message);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [id]);

  async function handleSubmit(values) {
    await editWorkout(id, values);
    navigate('/seances');
  }

  if (loading) return <p className="empty-state">Chargement de la séance…</p>;
  if (loadError) return <p className="alert alert-error">{loadError}</p>;

  return (
    <div className="form-page">
      <h1>Modifier la séance</h1>
      <p className="form-subtitle">Les champs sont pré-remplis avec les valeurs actuelles.</p>
      <WorkoutForm
        key={id || 'new'} // force un nouveau montage si on change de séance
        initialValues={initialValues}
        submitLabel="Enregistrer les modifications"
        onSubmit={handleSubmit}
      />
    </div>
  );
}

// Page des objectifs hebdomadaires.
function GoalsPage() {
  return (
    <>
      <div className="page-header">
        <div>
          <h1>Objectifs hebdomadaires</h1>
          <p>Définissez le nombre de minutes et de séances à atteindre chaque semaine.</p>
        </div>
      </div>
      <GoalsPanel />
    </>
  );
}

// Page 404 frontend (route "*").
function NotFound() {
  return (
    <div className="not-found">
      <h1>404</h1>
      <p>Cette page n’existe pas.</p>
      <Link to="/" className="btn">Retour au tableau de bord</Link>
    </div>
  );
}

export default function App() {
  return (
    <div className="app-shell">
      <Navbar />

      <main className="container">
        <Routes>
          {/* index = page affichée exactement sur "/" */}
          <Route path="/" element={<Dashboard />} />
          <Route path="/seances" element={<WorkoutList />} />
          <Route path="/ajouter" element={<AddPage />} />
          <Route path="/modifier/:id" element={<EditPage />} />
          <Route path="/objectifs" element={<GoalsPage />} />
          {/* * = toute URL non reconnue */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </main>

      <footer className="footer">Projet 07 — Suivi sportif React + Express + JSON · Fait maison ✍️</footer>
    </div>
  );
}
