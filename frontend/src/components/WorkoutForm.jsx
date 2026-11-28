// Formulaire réutilisable pour l'ajout ET la modification.
// On change seulement les props (initialValues, submitLabel, onSubmit).

import { useState } from 'react';

// Même liste que dans le modèle backend : c'est volontaire, on verra en fiche
// comment éviter cette duplication avec une source partagée.
const WORKOUT_TYPES = ['Cardio', 'Musculation', 'Yoga', 'Natation', 'Autre'];

const todayISO = () => new Date().toISOString().slice(0, 10);

const EMPTY_FORM = {
  date: todayISO(), // une séance saisie aujourd'hui par défaut
  type: 'Cardio',
  duration: '',
  calories: '',
  note: '',
};

// Field est défini HORS du composant principal.
// Si on le définissait à l'intérieur, React le recréerait à chaque frappe et
// l'input serait démonté/remonté -> perte du focus au clavier.
function Field({ name, label, type = 'text', placeholder = '', value, error, onChange, children }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children || (
        <input
          type={type}
          name={name}
          value={value}
          placeholder={placeholder}
          onChange={onChange}
        />
      )}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export default function WorkoutForm({ initialValues, submitLabel = 'Enregistrer', onSubmit }) {
  // useState avec fonction initialisatrice : calculée une seule fois au montage.
  const [form, setForm] = useState(() => ({
    ...EMPTY_FORM,
    ...(initialValues || {}), // les valeurs existantes écrasent les valeurs vides
  }));
  const [errors, setErrors] = useState({});
  const [busy, setBusy] = useState(false);
  const today = todayISO(); // borne "max" du champ date

  // Gestion générique des champs : l'attribut name de l'input donne la clé à modifier.
  const handleChange = (event) => {
    const { name, value } = event.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  // Validation côté client : elle évite un aller-retour inutile vers l'API.
  function validate() {
    const next = {};

    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date) || form.date > today) {
      next.date = 'Choisissez une date valide, pas dans le futur';
    }

    const duration = Number(form.duration);
    if (
      form.duration === '' ||
      !Number.isInteger(duration) ||
      duration < 1 ||
      duration > 1440
    ) {
      next.duration = 'Durée entière entre 1 et 1440 minutes';
    }

    const calories = Number(form.calories);
    if (
      form.calories === '' ||
      !Number.isInteger(calories) ||
      calories < 0 ||
      calories > 10000
    ) {
      next.calories = 'Calories entières entre 0 et 10000';
    }

    if (form.note.length > 200) {
      next.note = 'La note ne peut pas dépasser 200 caractères';
    }

    return next;
  }

  async function handleSubmit(event) {
    event.preventDefault(); // empêche le rechargement de la page par le navigateur

    const found = validate();
    setErrors(found);
    if (Object.keys(found).length > 0) return; // on s'arrête s'il y a des erreurs

    setBusy(true);
    try {
      // Conversion explicite : les champs type="number" renvoient des chaînes.
      await onSubmit({
        ...form,
        duration: Number(form.duration),
        calories: Number(form.calories),
      });
    } catch (err) {
      setErrors({ submit: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="workout-form" onSubmit={handleSubmit} noValidate>
      <div className="field-row">
        <Field name="date" label="Date *" type="date" value={form.date} error={errors.date} onChange={handleChange} />

        <Field name="type" label="Type de séance" value={form.type} error={errors.type}>
          <select name="type" value={form.type} onChange={handleChange}>
            {WORKOUT_TYPES.map((type) => (
              <option key={type} value={type}>
                {type}
              </option>
            ))}
          </select>
        </Field>
      </div>

      <div className="field-row">
        <Field
          name="duration"
          label="Durée (minutes) *"
          type="number"
          placeholder="45"
          value={form.duration}
          error={errors.duration}
          onChange={handleChange}
        />
        <Field
          name="calories"
          label="Calories brûlées *"
          type="number"
          placeholder="320"
          value={form.calories}
          error={errors.calories}
          onChange={handleChange}
        />
      </div>

      <Field name="note" label="Note (facultatif)" value={form.note} error={errors.note}>
        <textarea
          name="note"
          rows="4"
          maxLength="200"
          value={form.note}
          placeholder="Comment s'est passée la séance ?"
          onChange={handleChange}
        />
      </Field>

      {errors.submit && <p className="alert alert-error">{errors.submit}</p>}

      <button type="submit" className="btn" disabled={busy}>
        {busy ? 'Enregistrement…' : submitLabel}
      </button>
    </form>
  );
}
