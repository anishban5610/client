import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// In dev, /api requests are proxied to the Flask server so no CORS setup is needed.
export default defineConfig({
  plugins: [react()],
  server: {
    // Bind IPv4 loopback explicitly: by default Vite may listen on IPv6 (::1) only,
    // which makes http://127.0.0.1:5173 refuse connections.
    host: '127.0.0.1',
    port: 5173,
    proxy: { '/api': { target: process.env.VITE_PROXY_TARGET || 'http://127.0.0.1:5000', ws: true } },
  },
});
