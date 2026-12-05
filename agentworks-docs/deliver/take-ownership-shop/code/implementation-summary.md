# Implementation Summary - take-ownership-shop

Application code lives in the repository root (`backend/`, `frontend/`, `e2e/` and root config). This file records what each milestone added and the tests actually run.

## Milestone 01 - Project Foundation (completed 2026-12-05T04:01:14Z)

### Created
| Path | Purpose |
|---|---|
| `package.json`, `package-lock.json` | npm workspace (`frontend`), scripts `postinstall` (`uv sync`), `dev`, `dev:api`, `dev:web`, `seed`, `test`, `test:web`, `test:api`, `test:e2e`; dev deps `concurrently` 10.1, `@playwright/test` 1.65 |
| `pyproject.toml`, `uv.lock`, `.python-version` | Python `==3.12.*` (3.12.13 in use), virtual project; fastapi 0.165, uvicorn 0.55, sqlalchemy 2.1; dev: pytest 9.2, httpx2 2.18; pytest config (`backend/tests`, `pythonpath = backend`) |
| `.gitignore` (edited) | Adds `backend/data/`, `.pytest_cache/`, `*.tsbuildinfo` |
| `backend/app/db.py` | SQLAlchemy Core tables `products`, `orders`, `order_lines`; `make_engine`; `init_db` (seeds only a new database); `reset_db`; `TO_DB_PATH` override; default `backend/data/shop.db` |
| `backend/app/errors.py` | Single error body `{"detail": {"message", "fields"}}`; validation errors converted to field messages |
| `backend/app/main.py` | `create_app(db_path)` factory (uvicorn `--factory`), `/api/health`, products router, `/images` static mount on `seed/images/` |
| `backend/app/routes/products.py` | `GET /api/products`, `GET /api/products/{id}`, `GET /api/images`, `GET /api/credits` |
| `backend/seed.py` | `npm run seed`: reset to the sample data, delete every order |
| `backend/tests/conftest.py`, `backend/tests/test_seed.py` | Temp database per test; 10 tests (seed values unchanged, no orders, read by id, 404 body, restart keeps data, reset, seed command with `TO_DB_PATH`, photos served, photo list, credits) |
| `frontend/package.json` | React 19.3, react-router 8.5, @tanstack/react-query 5.108, react-hook-form 7.92; dev: vite 8.4, @vitejs/plugin-react 6.3, typescript 7.0, vitest 4.1, jsdom 29, @testing-library/react 16.3, @types/node |
| `frontend/vite.config.ts`, `frontend/tsconfig.json` | Dev server `127.0.0.1:5173` (strict port), proxy `/api` and `/images` to `API_TARGET` (default `http://127.0.0.1:8000`); Vitest with jsdom |
| `frontend/index.html`, `frontend/public/favicon.svg` | Google Fonts (Instrument Sans, Instrument Serif, JetBrains Mono); brand favicon |
| `frontend/src/main.tsx`, `App.tsx`, `index.css`, `types.ts`, `api.ts`, `pages/Home.tsx` | Providers and routes, brand tokens, `Product` type, API client with `ApiError` and `imageUrl`, placeholder home listing the products from the API |
| `frontend/tests/api.test.ts` | 5 Vitest tests (error parsing, photo URL) |
| `playwright.config.ts`, `e2e/console.ts`, `e2e/smoke.spec.ts` | Chrome channel; own backend on 8001 with `backend/data/e2e.db` (reset first) and own Vite on 5174; smoke test: 10 devices listed, no console errors |

### Checks run
| Check | Result |
|---|---|
| `npm install` | OK; `postinstall` ran `uv sync` ("Checked 23 packages") |
| `npm run seed` | OK: "10 sample products loaded, all orders deleted" into `backend/data/shop.db` |
| `npm test` | OK, exit 0: Vitest 5 passed, pytest 10 passed, Playwright 1 passed in Chrome |
| `npm run typecheck --workspace frontend` | OK on TypeScript 7.0 (after adding `@types/node`) |
| `npm run dev` | API on `127.0.0.1:8000`, Vite on `127.0.0.1:5173`; through the proxy: `/api/products` 10 items, `/api/products/d04` iPhone 13 Pro, `/images/pixel-6.jpg` 200 image/jpeg, `/api/images` 10 items, `/` 200 HTML, `/favicon.svg` 200 |
| Test isolation | Tests wrote only temp files and `backend/data/e2e.db`; `shop.db` kept its seed timestamp |
| Raw SQL scan | None (`text(`, `PRAGMA`, SQL keywords, `cursor(` not used) |
| `docs/`, `seed/` | Unchanged against `b743bbe` |

### Notes
- `httpx` was replaced by `httpx2` because Starlette 1.10 deprecates `httpx` for its test client; one third-party DeprecationWarning from FastAPI's telemetry import is filtered in the pytest config.
- npm resolved vitest 4.1 and jsdom 29 (peer ranges of the other packages), not the newest majors listed in the plan.
- `backend/app/errors.py` holds the error handlers so `main.py` stays short.

## Milestone 02 - Storefront and Product Detail (completed 2026-12-05T04:19:15Z)

### Created or changed
| Path | Purpose |
|---|---|
| `frontend/src/money.ts` | `formatVnd`: `190.000 ₫` (vi-VN grouping, non-breaking space) |
| `frontend/src/catalog.ts` | English category labels for the seed slugs, grade meanings, `hasBattery`, `filterProducts` (name contains search, case-insensitive with Unicode NFC, trimmed; AND category; AND grade) |
| `frontend/src/cart.tsx` | In-memory cart: reducer (`add` merges and caps at stock, `setQuantity` 1..stock, `remove`, `clear`), `unitCount`, `CartProvider`, `useCart` |
| `frontend/src/components/` | `Layout`, `Header` (cart link with unit count), `Footer` (photo credits link), `Money`, `GradeBadge` (code + meaning, brand color per grade), `BatteryInfo` (number + bar, nothing for accessories), `ProductPhoto` (photo or placeholder), `ProductCard`, `QuantityInput`, `StateMessage` (loading, error with retry, empty) |
| `frontend/src/pages/Home.tsx` | Tagline in Instrument Serif, search, category and grade selects, clear button, result count, grid, empty state; Sold out cards |
| `frontend/src/pages/Product.tsx` | Photo, category, name, price, grade with meaning, battery bar with %, description, stock and units already in the cart, quantity picker limited to stock minus cart, Add to cart, Sold out and "All available units are in your cart" states, 404 state |
| `frontend/src/pages/Credits.tsx`, `NotFound.tsx` | Photo credits table rendered from `seed/images/CREDITS.md`; not-found page |
| `frontend/src/App.tsx`, `index.css`, `tsconfig.json` | Routes under `Layout`; brand styles (rounded white panels, no outlines, grade colors Sea Green, Marigold, Coral, Cerulean; Sold out in Raspberry; darkened inks for small text); `resolveJsonModule` for tests |
| `frontend/tests/money.test.ts`, `catalog.test.ts`, `cart.test.ts`, `ProductCard.test.tsx` | 23 new Vitest tests (filters run on the real seed file, read only) |
| `e2e/storefront.spec.ts` (replaces `e2e/smoke.spec.ts`) | 5 Chrome tests: 10 devices with photo, price, grade, battery and Sold out; search and filters; product page details and add to cart with header count; sold-out device cannot be added; picker stops at stock; no console errors |

### Checks run
| Check | Result |
|---|---|
| `npm run typecheck --workspace frontend` | OK |
| `npm test` | OK, exit 0: Vitest 28 passed (5 files), pytest 10 passed, Playwright 5 passed in Chrome |
| Browser console (home, product page, credits) | No errors or warnings from the app (only React DevTools info and Vite debug lines) |

### Fix found by the checks
The first E2E run failed: the pages were blank because `useEffect(() => window.scrollTo(0, 0))` returned the value of `scrollTo`, which this Chrome version returns as a Promise, and React called it as the cleanup ("destroy is not a function"). Both effects that returned a value now use block bodies.
