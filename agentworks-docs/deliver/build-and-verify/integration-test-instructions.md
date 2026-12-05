# Integration Test Instructions

## Purpose
Check how the parts work together: the React store and admin, the FastAPI JSON API, and the SQLite file through SQLAlchemy Core. The app is one unit, so integration means frontend to API to database.

## Test Scenarios

### Scenario 1: API to database (pytest with FastAPI TestClient)
- **Description**: every endpoint against a real SQLite file: seeding, product reads and writes, quote, order creation in one transaction, order reads
- **Setup**: none; `backend/tests/conftest.py` builds the app on a new temporary file per test
- **Test steps**: `npm run test:api`
- **Expected results**: 69 passed
- **Cleanup**: automatic (pytest temporary folders)

### Scenario 2: Browser to API to database (Playwright, Chrome)
- **Description**: the store and admin pages in Chrome call the API through the Vite proxy and change the E2E database: browse, search, filter, buy, stock lowered, order listed in admin, admin add and edit shown in the store
- **Setup**: none; Playwright starts its own servers (see `e2e-test-instructions.md`)
- **Test steps**: `npm run test:e2e`
- **Expected results**: 12 passed (project `store`: 7, project `admin`: 5)
- **Cleanup**: none needed; `backend/data/e2e.db` is reset at the next run

### Scenario 3: Startup, persistence and reset with the real commands (manual)
- **Setup**: stop any running app
- **Test steps**:
  1. `npm run dev`, open http://localhost:5173, place an order and edit a product in admin
  2. Stop with Ctrl+C, run `npm run dev` again: the order and the edit are still there
  3. Stop, run `npm run seed`, start again: 10 sample devices as in the seed file, no orders
- **Expected results**: as listed. Warning: step 3 deletes every order in `backend/data/shop.db`.

## Setup Integration Test Environment

### 1. Start Required Services
Not needed for scenarios 1 and 2. For scenario 3: `npm run dev`.

### 2. Configure Service Endpoints
Not needed. The E2E run uses `TO_DB_PATH=backend/data/e2e.db` and `API_TARGET=http://127.0.0.1:8001`, set in `playwright.config.ts`.

## Run Integration Tests

### 1. Execute Integration Test Suite
```bash
npm test
```

### 2. Verify Service Interactions
- **Key scenarios**: listed above
- **Expected results**: `npm test` exits with code 0
- **Logs**: terminal; Playwright traces of failed tests in `test-results/` (git-ignored)

### 3. Cleanup
Nothing to clean. Stop `npm run dev` with Ctrl+C after scenario 3.
