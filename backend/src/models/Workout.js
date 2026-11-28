// « Modèle » de données : la forme d'une séance et les règles de validation.
// Avant c'était un schéma Mongoose ; maintenant c'est une simple fonction JavaScript.
// Le contrôleur l'appelle avant toute création ou modification.

// Liste fermée de types de séance : évite n'importe quelle valeur dans la base.
export const WORKOUT_TYPES = ['Cardio', 'Musculation', 'Yoga', 'Natation', 'Autre'];

// Fabrique une erreur avec le même format que celle qu'attend errorMiddleware.js.
// err.errors est un objet du type { duration: { message: '...' }, ... }.
function makeValidationError(errors) {
  const error = new Error('Données invalides');
  error.name = 'ValidationError'; // errorMiddleware reconnaît ce nom
  error.status = 400;
  error.errors = errors;
  return error;
}

// Une date YYYY-MM-DD valide, et pas dans le futur.
function validDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T12:00:00Z`); // midi UTC : évite les décalages de fuseau
  if (Number.isNaN(date.getTime())) return false;
  if (date.toISOString().slice(0, 10) !== value) return false; // refuse 2026-02-31
  const today = new Date().toISOString().slice(0, 10);
  return value <= today;
}

export function validateWorkout(input, { partial = false } = {}) {
  // partial = true pour un PUT : on ne vérifie que les champs réellement envoyés.
  const source = input && typeof input === 'object' ? input : {};
  const errors = {}; // on collecte TOUTES les erreurs avant de les renvoyer
  const clean = {}; // objet nettoyé et ne contenant que les champs autorisés

  const has = (name) => Object.hasOwn(source, name);

  // --- Date : obligatoire, format AAAA-MM-JJ, pas dans le futur ---
  if (!has('date')) {
    if (!partial) errors.date = { message: 'La date est obligatoire' };
  } else if (!validDate(source.date)) {
    errors.date = { message: 'Date invalide (AAAA-MM-JJ, pas dans le futur)' };
  } else {
    clean.date = source.date;
  }

  // --- Type : 'Autre' par défaut, sinon doit être dans la liste fermée ---
  if (!has('type')) {
    if (!partial) clean.type = 'Autre';
  } else if (!WORKOUT_TYPES.includes(source.type)) {
    errors.type = { message: `Type invalide : '${source.type}'` };
  } else {
    clean.type = source.type;
  }

  // --- Durée : nombre entier, de 1 à 1440 minutes ---
  if (!has('duration')) {
    if (!partial) errors.duration = { message: 'La durée est obligatoire' };
  } else {
    const duration = Number(source.duration);
    if (source.duration === '' || source.duration === null || !Number.isInteger(duration)) {
      errors.duration = { message: 'La durée doit être un nombre entier de minutes' };
    } else if (duration < 1 || duration > 1440) {
      errors.duration = { message: 'La durée doit être comprise entre 1 et 1440 minutes' };
    } else {
      clean.duration = duration;
    }
  }

  // --- Calories : nombre entier positif ou nul, maximum 10 000 ---
  if (!has('calories')) {
    if (!partial) errors.calories = { message: 'Les calories sont obligatoires' };
  } else {
    const calories = Number(source.calories);
    if (source.calories === '' || source.calories === null || !Number.isInteger(calories)) {
      errors.calories = { message: 'Les calories doivent être un nombre entier' };
    } else if (calories < 0 || calories > 10000) {
      errors.calories = { message: 'Les calories doivent être comprises entre 0 et 10000' };
    } else {
      clean.calories = calories;
    }
  }

  // --- Note : texte facultatif, 200 caractères maximum ---
  if (!has('note')) {
    if (!partial) clean.note = '';
  } else if (typeof source.note !== 'string') {
    errors.note = { message: 'La note doit être une chaîne de texte' };
  } else if (source.note.trim().length > 200) {
    errors.note = { message: 'La note ne peut pas dépasser 200 caractères' };
  } else {
    clean.note = source.note.trim();
  }

  // S'il y a au moins une erreur, on jette : asyncHandler la transmet à errorMiddleware.
  if (Object.keys(errors).length > 0) throw makeValidationError(errors);

  return clean;
}

export function validateGoals(input) {
  const source = input && typeof input === 'object' ? input : {};
  const errors = {};
  const clean = {};

  for (const field of ['minutes', 'sessions']) {
    const value = Number(source[field]);
    if (source[field] === '' || source[field] === null || !Number.isInteger(value) || value < 0) {
      errors[field] = {
        message: field === 'minutes'
          ? 'Les minutes doivent être un entier positif'
          : 'Le nombre de séances doit être un entier positif',
      };
    } else {
      clean[field] = value;
    }
  }

  if (Object.keys(errors).length > 0) throw makeValidationError(errors);
  return clean;
}
