// Routeur : associe une URL + une méthode HTTP à un contrôleur.
// Préfixe ajouté dans app.js : /api
// Le routeur contient donc /api/workouts, /api/goals et /api/stats.

import express from 'express';
import {
  getWorkouts,
  getWorkoutById,
  createWorkout,
  updateWorkout,
  deleteWorkout,
  getGoals,
  updateGoals,
  getStats,
} from '../controllers/workoutController.js';
import { asyncHandler } from '../middleware/asyncHandler.js';

const router = express.Router();

// CRUD des séances : même URL, deux verbes différents.
router
  .route('/workouts')
  .get(asyncHandler(getWorkouts))
  .post(asyncHandler(createWorkout));

// :id est un paramètre dynamique : /api/workouts/665f... -> req.params.id
router
  .route('/workouts/:id')
  .get(asyncHandler(getWorkoutById))
  .put(asyncHandler(updateWorkout))
  .delete(asyncHandler(deleteWorkout));

// Objectifs hebdomadaires : lecture et mise à jour.
router.route('/goals').get(asyncHandler(getGoals)).put(asyncHandler(updateGoals));

// Tableau de bord : statistiques calculées à partir du fichier JSON.
router.get('/stats', asyncHandler(getStats));

export default router;
