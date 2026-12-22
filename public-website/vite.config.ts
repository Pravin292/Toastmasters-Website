import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * The public website runs on its own port (with fallback), separate from the dashboard (5173/5174) and the API.
 * In development, /api is forwarded to the club API (scripts/dev.sh starts it on the first free port from 8080;
 * set API_PROXY_TARGET if it is not on 8081), so the browser never needs a cross-origin request.
 */
const api = process.env.API_PROXY_TARGET || 'http://127.0.0.1:8081';
/**
 * The forwarded request is server-to-server, so the browser's Origin header is dropped: the API's CORS rules list the
 * dashboard's origin only. (In production, serve the API under the same domain or add the website's domain to
 * CORS_ALLOWED_ORIGINS; see README.)
 */
const proxy = {
  '/api': {
    target: api,
    changeOrigin: true,
    configure: (p: { on: (event: 'proxyReq', cb: (req: { removeHeader: (h: string) => void }) => void) => void }) => {
      p.on('proxyReq', (req) => req.removeHeader('origin'));
    },
  },
};

export default defineConfig({
  plugins: [react()],
  server: { host: '127.0.0.1', port: Number(process.env.PUBLIC_SITE_PORT) || 5180, proxy },
  preview: { host: '127.0.0.1', port: 4180, proxy },
  build: { target: 'es2022', chunkSizeWarningLimit: 1200 },
});
