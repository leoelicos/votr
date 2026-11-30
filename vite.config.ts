import { reactRouter } from '@react-router/dev/vite';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [reactRouter()],
  // Unique ports so Votr never collides with other local projects.
  server: { port: 4463, strictPort: true },
  preview: { port: 4464, strictPort: true },
  resolve: {
    tsconfigPaths: true,
  },
  optimizeDeps: {
    // PGlite ships its own WASM + data bundle; let Node load it as-is.
    exclude: ['@electric-sql/pglite'],
  },
  ssr: {
    external: ['@electric-sql/pglite', 'pg'],
  },
});
