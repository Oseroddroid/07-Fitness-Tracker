// Les deux middlewares « de fin de chaîne » de l'API fitness.

// 1) Aucune route ne correspond -> 404 JSON (au lieu du HTML par défaut d'Express).
export function notFound(req, res, next) {
  const error = new Error(`Route inconnue : ${req.method} ${req.originalUrl}`);
  error.status = 404;
  next(error); // on passe la main au gestionnaire d'erreur
}

// 2) Gestionnaire d'erreur centralisé.
// IMPORTANT : Express reconnaît un middleware d'erreur à ses 4 paramètres (err, req, res, next).
export function errorHandler(err, req, res, next) {
  console.error('❌ Erreur API :', err.message);

  let status = err.status || 500;
  let message = err.message || 'Erreur serveur';

  // Erreur de validation (champ manquant, min, max, enum...) venue de models/Workout.js -> 400.
  // err.errors contient { duration: { message }, calories: { message }, ... }.
  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(' | ');
  }

  // Format de réponse IDENTIQUE pour toutes les erreurs : le frontend lit toujours `message`.
  res.status(status).json({
    success: false,
    status,
    message,
  });
}
