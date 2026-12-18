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
  },
});
