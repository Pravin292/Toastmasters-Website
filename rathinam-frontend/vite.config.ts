import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// scripts/dev.sh sets FRONTEND_PORT and VITE_API_BASE_URL. The API is called directly (CORS is configured on
// the backend), so there is no dev proxy to keep in sync.
export default defineConfig({
  plugins: [react()],
  server: {
    host: '127.0.0.1',
    port: Number(process.env.FRONTEND_PORT) || 5173,
    strictPort: true,
    // Only used when the app is shared through a tunnel (see scripts/share.sh): the browser calls /api on the same
    // origin and Vite forwards it to the local backend, so no CORS setup is needed.
    allowedHosts: ['.trycloudflare.com'],
    proxy: { '/api': { target: process.env.BACKEND_URL || 'http://127.0.0.1:8080', changeOrigin: true } },
  },
});
