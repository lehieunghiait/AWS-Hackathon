import { defineConfig } from '@playwright/test'

// The E2E run starts its own backend and frontend on separate ports with its own
// database (backend/data/e2e.db, reset first), so it needs nothing else running
// and never touches the app data in backend/data/shop.db.
const API_PORT = 8001
const WEB_PORT = 5174

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: 'list',
  timeout: 30_000,
  use: {
    baseURL: `http://127.0.0.1:${WEB_PORT}`,
    channel: 'chrome',
    trace: 'retain-on-failure',
  },
  // All specs share the E2E database. The store specs check the untouched sample data,
  // so the admin spec, which adds and edits products, runs after them.
  projects: [
    { name: 'store', testMatch: /(storefront|checkout|cart-persistence)\.spec\.ts$/ },
    { name: 'admin', testMatch: /(admin|orders|overview)\.spec\.ts$/, dependencies: ['store'] },
  ],
  webServer: [
    {
      command: `uv run python backend/seed.py && uv run uvicorn app.main:create_app --factory --app-dir backend --host 127.0.0.1 --port ${API_PORT}`,
      url: `http://127.0.0.1:${API_PORT}/api/health`,
      env: { TO_DB_PATH: 'backend/data/e2e.db' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
    {
      command: `npm run dev --workspace frontend -- --port ${WEB_PORT}`,
      url: `http://127.0.0.1:${WEB_PORT}`,
      env: { API_TARGET: `http://127.0.0.1:${API_PORT}`, VITE_CACHE_DIR: 'node_modules/.vite-e2e' },
      reuseExistingServer: false,
      timeout: 120_000,
    },
  ],
})
