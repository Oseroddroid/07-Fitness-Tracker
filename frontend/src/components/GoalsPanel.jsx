// Panneau des objectifs hebdomadaires : lecture + mise à jour.

import { useEffect, useState } from 'react';
import { useWorkouts } from '../context/WorkoutContext.jsx';

export default function GoalsPanel() {
  const { goals, loadGoals, saveGoals } = useWorkouts();
  const [form, setForm] = useState({ minutes: '', sessions: '' });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  // On charge les objectifs au premier rendu s'ils ne sont pas encore connus.
  useEffect(() => {
    if (!goals) loadGoals();
  }, [goals, loadGoals]);

  // Quand les objectifs arrivent (ou changent), on synchronise les champs du formulaire.
  useEffect(() => {
    if (goals) {
      setForm({ minutes: String(goals.minutes), sessions: String(goals.sessions) });
    }
  }, [goals]);

  function handleChange(event) {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setMessage('');
    setBusy(true);
    try {
      // Conversion : les champs number renvoient des chaînes ; le backend reconvertit aussi.
      await saveGoals({ minutes: Number(form.minutes), sessions: Number(form.sessions) });
      setMessage('Objectifs enregistrés ✔');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="goals-panel">
      <form className="goals-form" onSubmit={handleSubmit} noValidate>
        <div className="field-row">
          <label className="field">
            <span>Minutes par semaine *</span>
            <input
              type="number"
              name="minutes"
              min="0"
              step="1"
              value={form.minutes}
              onChange={handleChange}
            />
          </label>
          <label className="field">
            <span>Séances par semaine *</span>
            <input
              type="number"
              name="sessions"
              min="0"
              step="1"
              value={form.sessions}
              onChange={handleChange}
            />
          </label>
        </div>

        <button type="submit" className="btn" disabled={busy}>
          {busy ? 'Enregistrement…' : 'Enregistrer les objectifs'}
        </button>
      </form>

      {message && (
        <p className={message.includes('enregistrés') ? 'alert alert-success' : 'alert alert-error'}>
          {message}
        </p>
      )}
    </section>
  );
}
