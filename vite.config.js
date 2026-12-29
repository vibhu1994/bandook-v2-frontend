// Vite = the tool that runs the site while you develop (`npm run dev`) and
// bundles it into plain HTML/CSS/JS files for hosting (`npm run build`).
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Allow the Codespaces address (*.app.github.dev) to reach the dev server.
    allowedHosts: true,
    // While developing, the frontend calls /api/... on ITS OWN address, and
    // Vite forwards those requests to the backend on port 5000. Frontend and
    // backend then look like one site to the browser: no cross-site
    // problems, and only one Codespaces address to configure.
    proxy: {
      '/api': 'http://localhost:5000',
      '/auth/strava': 'http://localhost:5000',
    },
  },
});
