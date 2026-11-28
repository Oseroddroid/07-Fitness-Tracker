// Point d'entrée UNIQUE du backend.
// Rôle de ce fichier : lire la config, ouvrir le stockage, puis allumer le serveur.
// Toute la logique HTTP est déléguée à src/app.js (séparation des responsabilités).

import dotenv from 'dotenv'; // librairie qui lit le fichier .env et remplit process.env
import app from './src/app.js'; // l'application Express (routes + middlewares)
import { connectDB } from './src/config/db.js'; // fonction d'ouverture du stockage JSON

// On charge le .env AVANT de lire process.env.PORT.
dotenv.config();

const PORT = process.env.PORT || 5004; // valeur par défaut : 5004 (5001 est utilisé par le projet 01)

// await = on attend que le fichier de données soit prêt avant d'accepter des requêtes.
await connectDB();

// listen() démarre le serveur HTTP sur le port choisi.
app.listen(PORT, () => {
  console.log(`🚀 API fitness démarrée : http://localhost:${PORT}`);
  console.log(`   Health check : http://localhost:${PORT}/api/health`);
});
