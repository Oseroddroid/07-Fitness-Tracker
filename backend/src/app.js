// Fabrique et configure l'application Express.
// Ce fichier ne contient PAS de logique métier : il « assemble » les briques.

import express from 'express';
import cors from 'cors';
import workoutRoutes from './routes/workoutRoutes.js';
import { notFound, errorHandler } from './middleware/errorMiddleware.js';

const app = express(); // création de l'application (un simple middleware au départ)

// 1) CORS : autorise le frontend (5176) à appeler l'API (5004).
// Sans ça, le navigateur bloque les requêtes entre deux ports différents.
app.use(
  cors({
    origin: process.env.CORS_ORIGIN || 'http://localhost:5176',
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type'],
  })
);

// 2) Body parser : transforme le JSON reçu dans req.body.
app.use(express.json());

// 3) Route de santé : pratique pour vérifier que l'API est en ligne.
app.get('/api/health', (req, res) => {
  res.status(200).json({ ok: true, service: 'fitness-api' });
});

// 4) Toutes les routes /api/... sont déléguées au routeur dédié.
//    Le routeur contient /workouts, /workouts/:id, /goals et /stats.
app.use('/api', workoutRoutes);

// 5) Ces DEUX middlewares doivent rester EN FIN de fichier :
//    - notFound : aucune route ne correspond -> 404
//    - errorHandler : attrape toutes les erreurs passées à next(err) -> 4xx/5xx
app.use(notFound);
app.use(errorHandler);

export default app; // on exporte pour que server.js puisse l'utiliser
