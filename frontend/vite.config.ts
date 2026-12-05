import react from '@vitejs/plugin-react'
import { defineConfig } from 'vitest/config'

// The backend serves the JSON API and the seed photos; the dev server forwards both.
// The E2E run points API_TARGET at its own backend (see playwright.config.ts).
const apiTarget = process.env.API_TARGET ?? 'http://127.0.0.1:8000'

export default defineConfig({
  plugins: [react()],
  // The E2E run uses its own cache folder: Vite keeps one process lock per cache folder,
  // so `npm test` can start its dev server while `npm run dev` is running.
  cacheDir: process.env.VITE_CACHE_DIR ?? 'node_modules/.vite',
  server: {
    host: '127.0.0.1',
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': apiTarget,
      '/images': apiTarget,
    },
  },
  test: {
    environment: 'jsdom',
    include: ['tests/**/*.test.{ts,tsx}'],
  },
})
