// Configuration du serveur de développement Vite.

import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()], // active JSX + Fast Refresh (rechargement instantané)
  server: {
    port: 5176, // port de cette application (5173 est utilisé par le projet 01)
    open: false, // on n'ouvre pas le navigateur automatiquement
  },
});
