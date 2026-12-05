# Implementation Plan - take-ownership-shop

This plan is the single source of truth for the Implementation stage. Steps run in order; each is checked `[x]` as soon as it is done. After each milestone: short report (tests actually run, files changed), then stop for review and commit. On approval, work resumes at the first unchecked step.

## Unit Context

| Item | Value |
|---|---|
| Unit | `take-ownership-shop` (only unit) |
| Workspace root | `/Users/lehieunghia/Downloads/AWS-LAB/take-ownership-challenge` (greenfield) |
| Stories | None (User Stories skipped); traceability uses FR, BR and SC ids from `define/requirements/requirements.md` |
| Design inputs | `deliver/take-ownership-shop/functional-design/` (domain-entities, business-rules, business-logic-model, frontend-components) |
| Dependencies | No other units; external: npm registry and PyPI at install time only, Google Fonts at run time (optional) |
| Interfaces offered | JSON API in `business-logic-model.md` section 3; photos at `/images/<file>` |
| Database entities owned | `products`, `orders`, `order_lines` (one SQLite file) |
| Boundaries | Whole application: store, admin, API, data, tests |
| Out of scope | All Extras; anything listed as not needed in `docs/requirements.md` |
| Protected | `docs/` and `seed/` are read only |

## Versions (latest stable on npm at planning time, installed with `npm install <pkg>`; Python packages added with `uv add`)

vite 8.4, @vitejs/plugin-react 6.3, react and react-dom 19.3, react-router 8.5, @tanstack/react-query 5.108, react-hook-form 7.92, typescript 7.0, vitest 5.1, jsdom 31, @testing-library/react 16.3, @playwright/test 1.65, concurrently 10.1. Python 3.12 with fastapi, uvicorn, sqlalchemy (runtime) and pytest, httpx (dev). If a version breaks the build, the nearest working major is pinned and the change is noted in the milestone report.

## Milestone 01 - Project Foundation (FR-10, FR-11, FR-12; SC1, SC6)

- [x] Step 1: Root configuration
  - `package.json`: `private`, `workspaces: ["frontend"]`, scripts `postinstall` (`uv sync`), `dev` (`concurrently` running `dev:api` and `dev:web`), `dev:api` (`uv run uvicorn app.main:create_app --factory --app-dir backend --reload --reload-dir backend --host 127.0.0.1 --port 8000`; factory form so importing the app in tests never opens the app database), `dev:web`, `seed` (`uv run python backend/seed.py`), `test` (`test:web`, then `test:api`, then `test:e2e`), `test:web`, `test:api` (`uv run pytest`), `test:e2e` (`playwright test`); dev dependencies `concurrently`, `@playwright/test`
  - `.python-version` (`3.12`); `pyproject.toml` (`requires-python = "==3.12.*"`, no build system, pytest settings `testpaths = ["backend/tests"]`, `pythonpath = ["backend"]`); `uv add fastapi uvicorn sqlalchemy`, `uv add --dev pytest httpx2` (creates `uv.lock`; `httpx2` replaces `httpx`, which Starlette 1.10 deprecates for its test client)
  - `.gitignore`: add `backend/data/` and `.pytest_cache/`
- [x] Step 2: Data layer `backend/app/db.py`: paths (repo root, `seed/seed-products.json`, `seed/images/`, default `backend/data/shop.db`, `TO_DB_PATH` override), SQLAlchemy Core tables `products`, `orders`, `order_lines`, `make_engine()` (no raw SQL, so no `PRAGMA`), `init_db()` (create and seed only when `products` is missing, R-SEED-1/2), `reset_db()` (drop, create, seed, R-SEED-3), `load_seed_products()`
- [x] Step 3: API skeleton: `backend/app/__init__.py`, `backend/app/main.py` (`create_app(db_path=None)`, start-up `init_db`, `/api/health`, `/images` static mount on `seed/images/`, error handlers producing `{"detail": {"message", "fields"}}`), `backend/app/routes/__init__.py`, `backend/app/routes/products.py` (`GET /api/products`, `GET /api/products/{id}`, `GET /api/images`, `GET /api/credits`)
- [x] Step 4: Seed command `backend/seed.py` (resets the database at `TO_DB_PATH` or the default path, prints the product count)
- [x] Step 5: Backend tests `backend/tests/conftest.py` (fresh temp database per test, `TestClient`) and `backend/tests/test_seed.py` (new database has the 10 seed products with unchanged values and no orders; data survives a reopen; reset restores stock and deletes orders; photos are served)
- [x] Step 6: Frontend skeleton in `frontend/`: `package.json` (scripts `dev`, `build`, `test` = `vitest run`), `vite.config.ts` (React plugin, `127.0.0.1`, port from `--port` or 5173, proxy `/api` and `/images` to `API_TARGET` or `http://127.0.0.1:8000`, Vitest `jsdom` settings), `tsconfig.json`, `index.html` (Google Fonts: Instrument Sans, Instrument Serif, JetBrains Mono), `src/main.tsx`, `src/App.tsx` (providers and routes), `src/index.css` (brand tokens), `src/api.ts` (`request`, `ApiError`, product calls), `src/types.ts`, a minimal `Home` page listing the products from the API; Vitest `frontend/tests/api.test.ts` (error parsing, photo URL) (revised 2026-12-05T03:49:36Z)
- [x] Step 7: Root `playwright.config.ts` (Chrome channel, own backend on 8001 with `backend/data/e2e.db`, own Vite on 5174) and `e2e/smoke.spec.ts` (home lists the 10 devices, no console errors), moved forward from Step 23 so `npm test` works in M1. Install and check: `npm install` (runs `uv sync`), `npm run seed`, `npm test`, start `npm run dev` and confirm `/api/products` returns 10 products through the Vite proxy and a photo loads; stop the server
- [x] Step 8: Code summary `agentworks-docs/deliver/take-ownership-shop/code/implementation-summary.md` (M1 section); update `state.md`. Stop for review. Suggested commit: `Build: project foundation`

## Milestone 02 - Storefront and Product Detail (FR-1 to FR-4 add to cart, FR-11; SC1, SC2, SC8)

- [x] Step 9: Domain helpers: `frontend/src/money.ts` (`formatVnd`), `frontend/src/catalog.ts` (category labels, grade meanings, `filterProducts`), `frontend/src/cart.tsx` (context, reducer with `add` capped at stock, `setQuantity`, `remove`, `clear`, `unitCount`)
- [x] Step 10: Shared components in `frontend/src/components/`: `Layout`, `Header` (Store and Admin links, cart link with unit count), `Footer` (photo credit link), `Money`, `GradeBadge`, `BatteryInfo`, `ProductCard`, `QuantityInput`, `StateMessage`
- [x] Step 11: Pages `Home` (tagline, search, category and grade selects, grid, empty state), `Product` (photo or placeholder, description, price, grade meaning, battery bar, stock, picker limited by stock minus cart, add to cart, Sold out), `Credits`, `NotFound`; routes in `App.tsx`
- [x] Step 12: Vitest in `frontend/tests/`: `money.test.ts`, `catalog.test.ts` (case-insensitive search including Vietnamese names, category, grade, combined, no match), `cart.test.ts` (add, cap at stock, set quantity, remove, unit count), `ProductCard.test.tsx` (battery percentage shown, none for accessories, Sold out at stock 0)
- [x] Step 13: Run `npm run test:web`; check the store in the browser (10 devices, photos, prices, badges, battery, search and filters, product page, header count) and the console; update the code summary and `state.md`. Stop for review. Suggested commit: `Build: storefront and product detail`

## Milestone 03 - Cart and Checkout (FR-4 to FR-7, BR-6 to BR-9; SC3, SC4)

- [x] Step 14: Rules `backend/app/rules.py`: `shipping_fee`, `merge_items`, `price_lines` (unit prices from the database, line totals, subtotal, shipping, total, per-line problems), `validate_customer`; pytest `backend/tests/test_rules.py` (499.999 gives 30.000, 500.000 and 600.000 give 0; sold out, above stock and missing product are problems; merged duplicate lines; blank and whitespace-only fields rejected)
- [x] Step 15: Order API `backend/app/models.py` (customer, item, order and quote models) and `backend/app/routes/orders.py`: `POST /api/cart/quote`, `POST /api/orders` (one transaction, guarded stock update, code `TO-000001`, rollback on any failure), `GET /api/orders` (newest first), `GET /api/orders/{code}`
- [x] Step 16: pytest `backend/tests/test_orders.py`: stock 3 and quantity 2 succeeds with stock 1 left; quantity above stock gives 409 with stock unchanged and no order; sold out gives 409; a missing field gives 422 and no order; one bad line rolls back the whole order; totals include shipping; code format; newest first; 404 for an unknown code
- [x] Step 17: Frontend `Cart` (quote lines, quantity within stock, remove, subtotal, shipping, total, Checkout enabled only when orderable), `Checkout` (react-hook-form, four required fields with errors under each, summary, disabled submit while placing, 422 and 409 handling, clear cart and go to confirmation on success), `Confirmation` (code, lines, total); API calls for quote and orders; refresh product and order data after an order
- [x] Step 18: Vitest for the checkout form (empty fields show four errors and send no request); run `npm run test:api` and `npm run test:web`; place an order in the browser and confirm the stock drop; update the code summary and `state.md`. Stop for review. Suggested commit: `Build: shopping cart and checkout`

## Milestone 04 - Administration (FR-8, FR-9, BR-1 to BR-5, BR-10; SC3, SC5)

- [x] Step 19: Backend product writes: `validate_product` and `next_product_id` in `rules.py`; `POST /api/products` and `PUT /api/products/{id}` in `routes/products.py`
- [x] Step 20: pytest `backend/tests/test_products.py`: valid create gets `d11` and shows in the list; battery required for laptop, phone, tablet; battery rejected for accessory; battery outside 0-100, unknown grade or category, price 0, negative stock, unknown photo all give 422 with the field named; update changes the product and keeps the id; unknown id gives 404
- [x] Step 21: Frontend `AdminProducts` (table with photo, id, name, category, grade, battery, price, stock, Edit; Add product), `AdminProductForm` (add and edit, photo list with preview, battery disabled for Accessory, field errors, refresh product data on save), `AdminOrders` (table newest first with code, date, customer, total, status badge), `StatusBadge`; admin routes and the header Admin link
- [x] Step 22: Run `npm run test:api` and `npm run test:web`; in the browser add a product and edit grade, battery, price and stock, then confirm the store shows the change at once and the order from M3 is listed in admin; update the code summary and `state.md`. Stop for review. Suggested commit: `Build: administration`

## Milestone 05 - Testing (FR-13; SC7; mandatory checkpoint before any Extra)

- [x] Step 23: Check the root `playwright.config.ts` created in Step 7 (`testDir: "e2e"`, `use.channel: "chrome"`, base URL `http://127.0.0.1:5174`, two `webServer` entries: backend resets `backend/data/e2e.db` with `seed.py`, then uvicorn on port 8001 with `TO_DB_PATH`; frontend Vite on port 5174 with `API_TARGET=http://127.0.0.1:8001`; `reuseExistingServer: false`) and adjust it for the checkout test if needed
- [x] Step 24: `e2e/checkout.spec.ts`: home shows 10 devices; open a product, pick 2, add to cart, header count 2; change the quantity in the cart; submit checkout empty and see the field errors; fill the form and place the order; confirmation shows a `TO-` code and the total; the product's stock went down; the order is listed in admin; no console errors during the run
- [x] Step 25: Run `npm test` from the repo root with no dev server running; fix root causes of any failure and rerun; confirm the app database `backend/data/shop.db` is untouched by the tests
- [x] Step 26: Final code summary (files, endpoints, test counts), mark all steps, update `state.md` and `audit.md`. Present the Implementation completion message. Suggested commit: `Test: verify mandatory success criteria`

## Milestone 06 - Extras E1 (Change Request CR-01: approved 2026-12-05T07:47:34Z, done 2026-12-05T07:59:33Z)

Requirements and acceptance criteria: `define/requirements/requirements.md` section 9. Stage decisions, dependencies and the checkpoint: `define/plans/execution-plan.md`, section "Change Request CR-01". Starts only after P1 (stable commit) and P2 (user approval). Steps for any item the user does not approve are marked "not approved" rather than done.

- [x] Step 27: Functional design update: `business-rules.md` gets BR-11 phone, BR-12 email, BR-13 sort order, BR-14 stored cart; `frontend-components.md` gets the sort select (`home-sort-select`), the stored cart and the checkout phone and email rules
- [x] Step 28 (E1.1): `sortProducts` and `SORT_OPTIONS` in `frontend/src/catalog.ts`; sort select on `Home`, applied after search and filters; "Clear filters" resets it. Vitest in `frontend/tests/catalog.test.ts`: AC-E1-1, AC-E1-2, AC-E1-3, ties keep id order, the input list is not changed
- [x] Step 29 (E1.2): `frontend/src/cartStorage.ts` (`loadCart`, `saveCart`, key `take-ownership-cart-v1`, only `product_id` and `quantity`, defensive parsing); `CartProvider` loads the stored cart at start and saves on every change (not when a test passes its own lines); Cart and Checkout take names and photos from the quote. Vitest `frontend/tests/cartStorage.test.ts`: round trip, unreadable JSON, wrong shape, bad quantities, repeated ids added together, empty storage
- [x] Step 30 (E1.3 backend): phone and email checks in `clean_customer` (`backend/app/rules.py`). pytest: AC-E3-1 to AC-E3-3 as parametrized cases in `test_rules.py`; AC-E3-4 in `test_orders.py` (422 naming the field, no order, stock unchanged)
- [x] Step 31 (E1.3 frontend): the same rules in `Checkout.tsx` (react-hook-form `validate`), messages under the fields. Vitest in `Checkout.test.tsx`: invalid phone and email show their messages and send no order request
- [x] Step 32: E2E: `storefront.spec.ts` sorts with an active filter (AC-E1-2); new `e2e/cart-persistence.spec.ts` (AC-E2-1 to AC-E2-4, added to the `store` project in `playwright.config.ts`); `checkout.spec.ts` tries an invalid phone and email before the valid ones (AC-E3)
- [x] Step 33: Run `npm test` with no dev server; fix root causes; confirm `backend/data/shop.db` is untouched; add a Milestone 06 section to `code/implementation-summary.md`
- [x] Step 34: Build and Verify re-run for CR-01: regression of SC1-SC8 and each approved E1 criterion with evidence; update `build-and-verify-summary.md`, `state.md`, `audit.md`; present the Build and Verify gate. Suggested commit: `Extra: sorting cart persistence and checkout validation`

## Milestone 07 - Extras E2 (Change Request CR-02: approved 2026-12-05T08:05:05Z, done 2026-12-05T08:26:23Z)

Requirements: `define/requirements/requirements.md` section 10. Stage decisions: `define/plans/execution-plan.md`, "Change Request CR-02". The steps were written when CR-02 was approved and run in the same session.

- [x] Step 35: Functional design update: P-STATUS, cancellation and lookup rules in `business-rules.md`; `PATCH /api/orders/{code}/status`, `POST /api/orders/lookup` and the cancellation flow in `business-logic-model.md`; admin status actions and the Order lookup page in `frontend-components.md`
- [x] Step 36 (E2.1, E2.2 backend): `ALLOWED_TRANSITIONS`, `next_statuses`, `transition_error` in `rules.py`; `StatusChange` model; `change_status` route (one transaction, guarded status update, `restore_stock` on cancellation); `next_statuses` in every order. pytest `backend/tests/test_order_status.py`: AC-E2.1-1, AC-E2.1-2, AC-E2.2-1 to AC-E2.2-4 (including six simultaneous cancellations and a stale read)
- [x] Step 37 (E2.3 backend): `normalize_phone` in `rules.py`; `LookupRequest` model; `lookup_orders` route (exact match, minimal fields). pytest `backend/tests/test_order_lookup.py`: AC-E2.3-1 to AC-E2.3-3
- [x] Step 38 (E2.1, E2.2 frontend): `changeOrderStatus` in `api.ts`; status actions with a confirmation step for cancelling in `AdminOrders.tsx`; product and order data refreshed after a change. Vitest `frontend/tests/AdminOrders.test.tsx`
- [x] Step 39 (E2.3 frontend): `lookupOrders` in `api.ts`; `normalizePhone` in `customerRules.ts`; `pages/OrderLookup.tsx` with loading, error and empty states; header link; route `/order-lookup`; link on the confirmation page; styles in the new `src/orders.css` (so `index.css` keeps only the earlier fix). Vitest in `customerRules.test.ts`
- [x] Step 40: E2E `e2e/orders.spec.ts` in the `admin` project: ship then cancel in the admin with the confirmation, stock back once, repeated API cancellation refused, status after reload; lookup with field errors, two orders newest first, no customer names, empty state
- [x] Step 41: `npm test` with the user's dev server running; `shop.db` unchanged; read-only console check of the new pages; Build and Verify section for CR-02; `implementation-summary.md`, `state.md`, `audit.md`. Suggested commit: `Extra: order status cancellation and lookup`

## Milestone 08 - Extras E3 (Change Request CR-03: E3.1 done 2026-12-05T08:36:37Z; E3.2 waiting for design approval)

Requirements: `define/requirements/requirements.md` section 11. Stage decisions: `define/plans/execution-plan.md`, "Change Request CR-03".

- [x] Step 42: Functional design update for E3.1: overview rules in `business-rules.md`; `GET /api/admin/overview` in `business-logic-model.md`; the Overview page in `frontend-components.md`
- [x] Step 43 (E3.1 backend): `LOW_STOCK_AT_MOST` in `rules.py`; new `routes/admin.py` with `GET /api/admin/overview` (SQL sum of stored totals where status is not Cancelled, count of all orders, stock ≤ 3 lowest first); router added in `main.py`. pytest `backend/tests/test_admin_overview.py`: AC-E3.1-1 to AC-E3.1-5
- [x] Step 44 (E3.1 frontend): `AdminOverview` type and `getOverview` in `api.ts`; `pages/AdminOverview.tsx` (stat cards, running-low table, loading, error and empty states); "Overview" admin nav link; route `/admin/overview`; `overview` query refreshed by Checkout, AdminOrders and AdminProductForm; new `src/overview.css`. Vitest `frontend/tests/AdminOverview.test.tsx`
- [x] Step 45: E2E `e2e/overview.spec.ts` in the `admin` project (AC-E3.1-6): an order and an admin cancellation move revenue, order count and running low; `playwright.config.ts` admin project pattern includes `overview`
- [x] Step 46: `npm test`; `shop.db` unchanged; read-only screenshots of the page at 1280 and 390 px; Build and Verify section for CR-03; `implementation-summary.md`, `state.md`, `audit.md`. Suggested commit: `Extra: admin overview`
- [ ] Step 47 (E3.2, after design approval): `archived_at` column, `ALTER TABLE` in `init_db` for an existing file, archive filters in product reads, quote and order, guarded stock decrease, low-stock filter
- [ ] Step 48 (E3.2): `DELETE /api/products/{id}` (guarded, 204, 404 on repeat). pytest: catalog, stale cart, order history, cancellation restore, overview, id reuse, seed reset, existing database upgrade
- [ ] Step 49 (E3.2): Delete button with confirmation and Keep in `AdminProducts.tsx`; `deleteProduct` in `api.ts`; refresh products, product, quote, overview. Vitest for confirm and keep
- [ ] Step 50 (E3.2): E2E delete flow, including a stored cart with the deleted product and an existing order still shown
- [ ] Step 51 (E3.2): `npm test`, Build and Verify section, docs. Suggested commit: `Extra: delete product`

## Milestone 09 - Extra E4 Product Comparison (Change Request CR-04: done 2026-12-05T09:00:04Z)

Requirements: `define/requirements/requirements.md` section 12. Stage decisions: `define/plans/execution-plan.md`, "Change Request CR-04".

- [x] Step 52: Functional design update: comparison rules in `business-rules.md`; no API change noted in `business-logic-model.md`; card button, compare bar and Compare page in `frontend-components.md`
- [x] Step 53: `src/compareList.ts` (reducer: add, remove, replace, keepOnly, clear; at most 2 distinct ids; safe localStorage read and write) and `src/compare.tsx` (`CompareProvider`, `useCompare`), provider in `App.tsx`. Vitest `tests/compareList.test.ts`
- [x] Step 54: compare button in `ProductCard.tsx`; `components/CompareBar.tsx` on `Home.tsx`; `pages/Compare.tsx` at `/compare`; `src/compare.css`. Vitest `tests/Compare.test.tsx` and new cases in `tests/ProductCard.test.tsx`
- [x] Step 55: manual check in Chrome on the user's dev server; layout fixes found there (button row clipped on cards; action buttons stretched; narrow-screen overflow)
- [x] Step 56: `npm test`; `shop.db` unchanged; Build and Verify section for CR-04; `implementation-summary.md`, `state.md`, `audit.md`. Suggested commit: `Extra: product comparison`

## Not Applicable Steps (from the AgentWorks step list)

- Database migration scripts: not needed; tables are created by SQLAlchemy `metadata.create_all` on a new database and recreated by `npm run seed`.
- Deployment artifacts: not needed; the app runs locally with `npm run dev`. Run instructions go in `SUBMISSION.md` at the Submission checkpoint.
- API documentation: FastAPI serves it at `http://127.0.0.1:8000/docs`; the contract is in `business-logic-model.md`.

## After This Stage

Build and Verify (separate AgentWorks stage, SC1-SC8 with evidence and the build-and-verify documents), then the Submission checkpoint (`SUBMISSION.md`, docs/seed check against `b743bbe`, `Deploy: submission`, push). Extras only through an approved scope change after Build and Verify.
