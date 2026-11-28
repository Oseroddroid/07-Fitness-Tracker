// Petit middleware utilitaire : évite d'écrire try/catch dans chaque contrôleur.
//
// Express 4 ne capture PAS automatiquement les erreurs des fonctions async.
// asyncHandler enveloppe la fonction, attrape le rejet et le transmet à next(err).
// Ensuite c'est errorMiddleware.js qui fabrique la réponse JSON.

export const asyncHandler = (fn) => (req, res, next) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};
