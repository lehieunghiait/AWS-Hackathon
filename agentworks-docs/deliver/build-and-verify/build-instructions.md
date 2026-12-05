# Build Instructions

## Prerequisites
- **Build tools**: Node.js 22.12 or later with npm (checked with Node 25.2.1, npm 11.6.2); uv (checked with 0.13.13), which installs Python 3.12 by itself if it is missing (checked with CPython 3.12.13)
- **Browser**: Google Chrome installed (used by the Playwright test through `channel: 'chrome'`; no `npx playwright install`)
- **Dependencies**: npm packages from `package-lock.json` (root and the `frontend/` workspace); Python packages from `uv.lock` (fastapi, uvicorn, sqlalchemy; dev: pytest, httpx2)
- **Environment variables**: none needed. Optional: `TO_DB_PATH` (other SQLite file, relative to the repo root), `API_TARGET` (backend URL for the Vite proxy). The tests set both for themselves.
- **System**: macOS, Linux or Windows; about 400 MB disk for `node_modules` and `.venv`; internet only for the install and, optionally, Google Fonts

## Build Steps

### 1. Install Dependencies
```bash
npm install
```
Installs the root and `frontend/` packages; the `postinstall` script runs `uv sync`, which creates `.venv/` with Python 3.12.

### 2. Configure Environment
Nothing to configure. The database file `backend/data/shop.db` is created and filled with the 10 sample devices on the first start.

### 3. Run the App (the app is served by the dev servers; there is no deployment)
```bash
npm run dev
```
Starts the API (`http://127.0.0.1:8000`) and the store (`http://localhost:5173`) together. Open http://localhost:5173. Stop with Ctrl+C.

Optional checks:
```bash
npm run typecheck --workspace frontend   # TypeScript check
npm run build --workspace frontend       # production bundle in frontend/dist (not needed to run the app)
npm run seed                             # back to the sample data, every order deleted
```

### 4. Verify Build Success
- **Expected output**: `npm install` ends with "found 0 vulnerabilities" after uv's "Installed ... packages"; `npm run dev` prints "Uvicorn running on http://127.0.0.1:8000" and "VITE ... ready" with `http://127.0.0.1:5173/`
- **Build artifacts**: `node_modules/`, `.venv/`, `backend/data/shop.db` (created on first start; git-ignored); `frontend/dist/` only when `npm run build` is run
- **Acceptable warnings**: React DevTools and Vite info lines in the browser console

## Troubleshooting

### Install fails with dependency errors
- **Cause**: no network, an old Node.js, or `uv` not on the PATH (the `postinstall` step fails)
- **Solution**: check `node --version` (22.12 or later) and `uv --version`; reconnect and rerun `npm install`; on Windows, if PowerShell blocks `npm.ps1`, run `Set-ExecutionPolicy -Scope CurrentUser RemoteSigned`

### `npm run dev` fails with "port already in use"
- **Cause**: another process listens on 8000 or 5173 (the Vite port is strict)
- **Solution**: stop the other process (or the earlier `npm run dev`) and start again

### TypeScript errors
- **Cause**: edited sources
- **Solution**: run `npm run typecheck --workspace frontend` and fix the reported file and line
