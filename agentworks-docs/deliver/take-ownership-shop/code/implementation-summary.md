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

## Milestone 03 - Cart and Checkout (completed 2026-12-05T04:29:05Z)

### Created or changed
| Path | Purpose |
|---|---|
| `backend/app/rules.py` | The one place for the rules: `shipping_fee` (free from 500.000 ₫, else 30.000 ₫), `stock_problem`, `merge_items`, `price_lines` (prices from the database, subtotal, shipping, total, per-line problems), `problem_message`, `clean_customer` (four required, trimmed fields), `order_code` (`TO-` + 6 digits), `utc_now` |
| `backend/app/models.py` | Pydantic request shapes: cart item (`quantity` integer of at least 1), quote request, customer, order request (at least one item) |
| `backend/app/routes/orders.py` | `POST /api/cart/quote`; `POST /api/orders` in one transaction (insert order New, set code, insert lines with unit price and name, lower stock with a guarded `stock >= quantity` update; any failure rolls back everything); `GET /api/orders` newest first; `GET /api/orders/{code}` |
| `backend/app/main.py` | Registers the orders router |
| `backend/tests/test_rules.py` | 21 tests (with parametrized cases): shipping at 1, 190.000, 499.999, 500.000, 500.001, 600.000, 14.900.000; totals; prices from products; stock 0, 3/4, 3/3, 3/2, 1/1; problems and messages; empty cart; merged lines; required and trimmed customer fields; order code |
| `backend/tests/test_orders.py` | 16 tests: stock 3 and quantity 2 leaves 1 with code `TO-000001` and status New; buying all stock leaves 0 and the next order is refused; shipping below and above 500.000 ₫; above stock, sold out, unknown product and one bad line refused with no order and no stock change; duplicate lines added up; empty or missing customer fields give 422 per field; zero quantity and empty cart refused; a stock change during checkout rolls back the whole order; newest first; read by code and 404; unit price kept after a price change; quote reports problems |
| `frontend/src/types.ts`, `api.ts` | Quote and Order types; `quoteCart`, `createOrder`, `getOrders`, `getOrder` |
| `frontend/src/cart.tsx`, `useQuote.ts` | `sync` action refreshes name, photo, price and stock from the quote; `useQuote` asks the backend for the cart totals whenever the cart changes |
| `frontend/src/components/OrderTotals.tsx` | Subtotal, shipping (with "free from 500.000 ₫" from the backend), total |
| `frontend/src/pages/Cart.tsx` | Lines with photo, unit price, quantity within the current stock, line total, Remove; stock problems per line; summary; checkout enabled only when the backend says the cart can be ordered |
| `frontend/src/pages/Checkout.tsx` | react-hook-form with name, phone, email, address (required, trimmed), errors under each field, "no online payment" note, order summary, submit disabled while placing; 422 field errors and 409 stock messages shown; on success the cart is cleared, product and order data refreshed, confirmation opened |
| `frontend/src/pages/Confirmation.tsx` | Order code, lines, totals, status; works after a refresh |
| `frontend/src/App.tsx`, `index.css`, `components/QuantityInput.tsx` | Routes `/cart`, `/checkout`, `/orders/:code`; cart and checkout styles; clearer button labels ("Increase quantity of Lenovo ThinkPad T14") |
| `frontend/tests/Checkout.test.tsx` | 3 Vitest tests: backend totals shown; four field errors and no order request; spaces-only counts as empty |
| `e2e/checkout.spec.ts` | 2 Chrome tests: full purchase (add, change quantity in the cart, empty-field errors, place order, `TO-` code and total on the confirmation, cart count back to 0, stock 6 to 4); shipping below 500.000 ₫ and removing a line |

### Checks run
| Check | Result |
|---|---|
| `uv run pytest` | 47 passed: 10 seed, 21 rules (with parametrized cases), 16 orders |
| `npm run typecheck --workspace frontend` | OK |
| `npm test` | OK, exit 0: Vitest 31 passed (6 files), pytest 47 passed, Playwright 7 passed in Chrome |

### Fix found by the checks
The first E2E run had 2 failures caused by the tests, not the app: the purchase test bought the Pixel 6 that the storefront test later expected at full stock (the specs share the E2E database), and `page.goto('/cart')` reloads the page, which empties the in-memory cart. The purchase test now buys the ThinkPad (d02) and moves between pages with links.

## Milestone 04 - Administration (completed 2026-12-05T04:37:34Z)

### Created or changed
| Path | Purpose |
|---|---|
| `backend/app/rules.py` | `CATEGORIES`, `GRADES`, `validate_product` (name 1-120, category, grade, battery 0-100 for laptop/phone/tablet and none for accessory, price 1 or more, stock 0 or more, description up to 1000, photo none or from `seed/images/`), `next_product_id` (`d11`, `d12`, ...) |
| `backend/app/models.py` | `ProductInput` (strict integers for battery, price, stock) |
| `backend/app/routes/products.py` | `POST /api/products` (201, new id), `PUT /api/products/{id}` (200, id unchanged, 404 when unknown); both return 422 with a message per field |
| `backend/tests/test_products.py` | 22 tests (with parametrized cases): add gives `d11` then `d12` and the store lists it; no photo and empty description allowed; battery required 0-100 for the three device categories, refused for accessories, limits 0 and 100 accepted; name, category, grade, price, stock, photo, description and text-in-number refused; edit of grade, battery, price and stock visible at once and stock 0 blocks orders; invalid edit changes nothing; unknown id 404; id pattern |
| `frontend/src/productForm.ts`, `api.ts` | Form values, conversion to the API body, client-side rules mirroring `validate_product`; `createProduct`, `updateProduct` |
| `frontend/src/components/AdminNav.tsx`, `StatusBadge.tsx`, `Header.tsx` | Admin tabs (Products, Orders); order status colors (New Cerulean, Shipping Marigold, Completed Sea Green, Cancelled Raspberry); "Admin" link in the store header (Q3) |
| `frontend/src/pages/AdminProducts.tsx` | Table: photo, id, name, category, grade badge, battery or "No battery", price, stock with Sold out, Edit; Add product; saved notice |
| `frontend/src/pages/AdminProductForm.tsx` | Add and edit with react-hook-form: all fields, battery disabled and cleared for Accessory, photo list from `GET /api/images` with preview and "No photo", errors under fields (browser and backend), product data refreshed on save |
| `frontend/src/pages/AdminOrders.tsx` | Table newest first: code, created date and time, customer with phone and email, items, total, status badge; empty state |
| `frontend/src/App.tsx`, `index.css` | Routes `/admin` (to products), `/admin/products`, `/admin/products/new`, `/admin/products/:id/edit`, `/admin/orders`; admin styles |
| `frontend/tests/productForm.test.ts` | 7 Vitest tests: conversion, accessory battery and empty photo to null, non-whole numbers to null, battery 0-100 rule, other field rules, edit form values |
| `playwright.config.ts`, `e2e/admin.spec.ts` | Projects: `store` (storefront, checkout) then `admin` (depends on store; shared E2E database). 5 Chrome tests: products table with grade, battery, stock; add with field errors (empty form, battery 101) then the store shows 11 devices with the new one; accessory battery disabled; edit iPad grade, battery, price, stock to 0 and the store shows it at once with Sold out; orders table newest first with code, customer, total 2.900.000 ₫, status New, followed by the checkout test's order |

### Checks run
| Check | Result |
|---|---|
| `npm run typecheck --workspace frontend` | OK |
| `npm test` | OK, exit 0, first run: Vitest 38 passed (7 files), pytest 69 passed, Playwright 12 passed in Chrome (7 store, 5 admin) |
| Admin and store in sync | Covered by E2E: added product and edited grade, battery, price, stock appear in the store on the next page load; the store checkout order appears in admin |
| App data untouched | `backend/data/shop.db` still at its 10:55 seed time; tests wrote only temp files and `e2e.db` |
| `docs/`, `seed/` | Unchanged against `b743bbe` |

## Milestone 05 - Testing (completed 2026-12-05T07:27:00Z)

### Steps
| Step | Result |
|---|---|
| 23 Playwright config | Checked: `channel: 'chrome'`, two `webServer` entries (API 8001 with `TO_DB_PATH=backend/data/e2e.db` reset by `seed.py`; Vite 5174 with `API_TARGET`), `reuseExistingServer: false`, projects `store` then `admin` |
| 24 Purchase E2E | Done in M3 (`e2e/checkout.spec.ts`) and M4 (`e2e/admin.spec.ts` checks the order in admin) |
| 25 `npm test` with no dev server | Exit 0 twice (18 s each). `shop.db` checksum unchanged |
| 26 Final summary | This section; Build and Verify documents in `agentworks-docs/deliver/build-and-verify/` |

### Changed during verification
| Path | Change |
|---|---|
| `frontend/src/components/QuantityInput.tsx` | The field shows the limited value at once (typing 9 with 3 in stock shows 3, also when the quantity was already 3) |
| `frontend/tests/QuantityInput.test.tsx` | 4 Vitest tests: typed value limited to stock, limit shown when already at stock, minimum 1 and button limits, empty while typing then restored on blur |
| `frontend/src/index.css` | Photo boxes keep 4:3 (`overflow: hidden`), so every home card has the same photo height |

### Final test counts
Vitest 42 passed (8 files), pytest 69 passed, Playwright 12 passed in Chrome. Frontend type check and production build OK.

## Milestone 06 - Extras E1, Change Request CR-01 (completed 2026-12-05T07:59:33Z)

### Created or changed
| Path | Purpose | Extra |
|---|---|---|
| `frontend/src/catalog.ts` | `SortKey`, `SORT_OPTIONS`, `sortProducts` (stable; no battery value always last) | E1.1 |
| `frontend/src/pages/Home.tsx` | "Sort by" select (`home-sort-select`) applied after search and filters; "Clear filters" also resets the sort | E1.1 |
| `frontend/src/cartStorage.ts` (new) | `parseStoredCart`, `loadCart`, `saveCart`: key `take-ownership-cart-v1`, ids and quantities only, defensive parsing, storage errors ignored | E1.2 |
| `frontend/src/cart.tsx` | `restoreLines`; `CartProvider` loads the stored cart at start and saves on every change (not when a test passes `initialLines`) | E1.2 |
| `frontend/src/pages/Cart.tsx` | Name, photo, unit price and line total from the quote; "Loading..." until it arrives; "Device no longer available" for missing products | E1.2 |
| `backend/app/rules.py` | `PHONE_PATTERN` (`0[0-9]{9}`), `EMAIL_PATTERN`, format checks in `clean_customer` after the required check | E1.3 |
| `frontend/src/customerRules.ts` (new), `frontend/src/pages/Checkout.tsx` | `customerFieldError` with the same rules; used by the form; placeholders `0901234567`, `name@domain.com` | E1.3 |
| `frontend/vite.config.ts`, `playwright.config.ts` | `cacheDir` from `VITE_CACHE_DIR`; the E2E Vite uses `node_modules/.vite-e2e`, so `npm test` also runs while `npm run dev` is running (Vite 8 allows one dev process per cache folder) | Test fix |
| `backend/tests/test_rules.py`, `test_orders.py` | 25 new tests: valid and invalid phones and emails (AC-E3-1 to AC-E3-3), required messages kept, direct API 422 with no order and no stock change, valid order with trimmed values | E1.3 |
| `frontend/tests/catalog.test.ts`, `cartStorage.test.ts` (new), `customerRules.test.ts` (new), `Checkout.test.tsx` | 17 new Vitest tests: sorting AC-E1-1 to AC-E1-3 and ties; storage round trip, empty, unreadable, bad entries, repeated ids, restored lines, missing or broken storage; customer rules; checkout form refuses invalid phone and email | E1.1-E1.3 |
| `e2e/storefront.spec.ts`, `e2e/cart-persistence.spec.ts` (new), `e2e/checkout.spec.ts`, `e2e/admin.spec.ts` | 6 new Chrome tests: sorting with filters and search; refresh keeps cart and count; corrupted storage; missing product and above-stock lines; empty after order and refresh; direct invalid API order. The purchase test now tries an invalid phone and email first. The admin orders test checks newest-first order without a fixed order count | E1.1-E1.3 |

### Checks run
| Check | Result |
|---|---|
| `npm run typecheck --workspace frontend` | OK |
| `npm test` | Exit 0 in 23 s: Vitest 59 passed (10 files), pytest 94 passed, Playwright 18 passed in Chrome (store 13, admin 5), run while the user's `npm run dev` was running |
| App data | `backend/data/shop.db` checksum `ed9e04691f8cb75a` unchanged |
| User's running dev server (read only) | API and proxy answer; home shows 10 devices with the sort select, no console errors, photo boxes 275 x 206 px |

### Issue found and fixed
The first `npm test` run after the change failed in the Playwright start-up, not in a test: Vite 8 refused to start the E2E dev server ("Found another Vite dev process for this project") because the user's `npm run dev` was running. The E2E Vite now uses its own cache folder; rerun passed.

## Milestone 07 - Extras E2, Change Request CR-02 (completed 2026-12-05T08:26:23Z)

### Created or changed
| Path | Purpose | Extra |
|---|---|---|
| `backend/app/rules.py` | `CANCELLED_STATUS`, `ALLOWED_TRANSITIONS` (P-STATUS), `next_statuses`, `transition_error`, `normalize_phone` | E2.1, E2.3 |
| `backend/app/models.py` | `StatusChange`, `LookupRequest` | E2.1, E2.3 |
| `backend/app/routes/orders.py` | `next_statuses` in every order; `read_order_row`; `restore_stock`; `PATCH /api/orders/{code}/status` (one transaction, guarded status update, restoration on cancellation, rollback on any failure); `POST /api/orders/lookup` (exact phone match, code, status, date, total, items only) | E2.1, E2.2, E2.3 |
| `backend/tests/test_order_status.py` (new) | 17 tests: policy moves, persistence after restart, 7 refused moves with nothing changed, unknown status and order, restoration for New and Shipping orders and multi-line orders, repeated, stale and 6 simultaneous cancellations restore once, failed restoration rolls back, history unchanged | E2.1, E2.2 |
| `backend/tests/test_order_lookup.py` (new) | 14 tests: only that phone's orders newest first, no customer details, spaces dots hyphens ignored, empty list, partial numbers, invalid phones, read only | E2.3 |
| `frontend/src/types.ts`, `api.ts`, `customerRules.ts` | `next_statuses`, `LookupOrder`; `changeOrderStatus`, `lookupOrders`; `normalizePhone` | E2.1-E2.3 |
| `frontend/src/pages/AdminOrders.tsx` | Status actions from `next_statuses`, confirmation before cancelling, disabled while sending, row error message, data refresh | E2.1, E2.2 |
| `frontend/src/pages/OrderLookup.tsx` (new), `App.tsx`, `components/Header.tsx`, `pages/Confirmation.tsx`, `main.tsx`, `orders.css` (new) | Lookup page and route `/order-lookup`, header link, link from the confirmation page, styles | E2.3 |
| `frontend/tests/AdminOrders.test.tsx` (new), `customerRules.test.ts` | 5 new Vitest tests: only allowed moves offered; Keep order sends nothing; one PATCH after confirmation; final orders without actions; phone normalization | E2.1-E2.3 |
| `e2e/orders.spec.ts` (new), `playwright.config.ts` | 2 Chrome tests in the `admin` project: ship, keep, cancel with confirmation, stock back once, repeated API cancel 409, status after reload, stock on the product page; lookup with field errors, two orders newest first, no names, empty state | E2.1-E2.3 |

### Checks run
| Check | Result |
|---|---|
| `npm run typecheck --workspace frontend` | OK |
| `npm test` | Exit 0 in 25 s: Vitest 64 passed (11 files), pytest 125 passed, Playwright 20 passed in Chrome; run with the user's dev server running |
| Concurrency tests repeated | `concurrent`, `stale` and `repeated` cancellation tests: 8 runs, all passed |
| App data | `backend/data/shop.db` checksum `ed9e04691f8cb75a` unchanged |
| User's dev server, read only | `/order-lookup` and `/admin/orders` load with no console errors |

### Issues found
- One Vitest test failed first because its fetch mock did not keep the cancellation, so the refetch showed the order as New again; the mock now keeps state like the backend. Rerun passed.
- Not caused by E2: opening a non-existent order URL (`/orders/TO-999999`) logs 2 "Failed to load resource: 404" lines in Chrome, one per attempt (React Query retries once). The page itself shows "This order was not found." Not changed; see the Build and Verify summary.

## Milestone 08 - Extras E3, Change Request CR-03 (E3.1 completed 2026-12-05T08:36:37Z)

### Created or changed
| File | Change |
|---|---|
| `backend/app/rules.py` | `LOW_STOCK_AT_MOST = 3` |
| `backend/app/routes/admin.py` (new) | `GET /api/admin/overview` |
| `backend/app/main.py` | Includes the admin router |
| `backend/tests/test_admin_overview.py` (new) | 8 tests: zero state, seed running low and the 3/4 boundary, stored totals with shipping, stored totals after a price change, cancelled orders left out of revenue but counted, only-cancelled revenue 0, running low after an order, a cancellation and an edit, empty running low |
| `frontend/src/types.ts`, `api.ts` | `AdminOverview` type, `getOverview` |
| `frontend/src/pages/AdminOverview.tsx` (new), `overview.css` (new), `main.tsx` | Overview page and styles |
| `frontend/src/App.tsx`, `components/AdminNav.tsx` | Route and nav link |
| `frontend/src/pages/Checkout.tsx`, `AdminOrders.tsx`, `AdminProductForm.tsx` | Also refresh `overview` after their change |
| `frontend/tests/AdminOverview.test.tsx` (new) | 3 tests: values and rows, empty and zero states, error with retry |
| `e2e/overview.spec.ts` (new), `playwright.config.ts` | 1 Chrome test in the `admin` project |

E3.2: no code. Design only (`requirements.md` section 11, FR-E8).

### Checks run
| Check | Result |
|---|---|
| `npm run typecheck --workspace frontend` | OK |
| `npm test` | Exit 0 in 24 s: Vitest 67 passed (12 files), pytest 133 passed, Playwright 21 passed in Chrome; run with the user's dev server running |
| App data | `backend/data/shop.db` checksum `956518fb9cdef4ec` unchanged during the run |
| User's dev server, read only | `/admin/overview` at 1280 and 390 px, no console errors |

### Issues found
- One new pytest assertion was wrong (it expected `d05` before `d03` at equal stock; the rule orders by id). The test was fixed, not the code.
- The first E2E version used `d07`, but an earlier admin spec lowers its stock. The test now picks any device with stock above 3.
- Not caused by E3: at 390 px every page is 541 px wide because the shared header does not wrap. The overview content fits (342 px). Not changed without approval.

## Milestone 09 - Extra E4 Product Comparison, Change Request CR-04 (completed 2026-12-05T09:00:04Z)

### Created or changed
| File | Change |
|---|---|
| `frontend/src/compareList.ts` (new) | Reducer, `parseStoredCompare`, `loadCompare`, `saveCompare` |
| `frontend/src/compare.tsx` (new) | `CompareProvider`, `useCompare` |
| `frontend/src/components/CompareBar.tsx` (new) | Store compare bar |
| `frontend/src/pages/Compare.tsx` (new) | Compare page, `batteryText` |
| `frontend/src/compare.css` (new), `main.tsx` | Styles |
| `frontend/src/App.tsx` | Provider and `/compare` route |
| `frontend/src/components/ProductCard.tsx`, `pages/Home.tsx` | Compare button; compare bar |
| `frontend/tests/compareList.test.ts` (new) | 8 tests: two distinct ids, duplicate refused, third refused, remove, replace (and refused replace), keepOnly, clear, stored-data parsing, blocked storage |
| `frontend/tests/Compare.test.tsx` (new) | 8 tests: laptop vs accessory values, sold out and current API values, missing photo and battery, remove then add, replace and its options, empty state, removed product notice, API error |
| `frontend/tests/ProductCard.test.tsx` | Wrapped in `CompareProvider`; 3 new tests: toggle, full at two, sold-out device can be compared |

No backend, checkout, cart or stock file changed.

### Checks run
| Check | Result |
|---|---|
| `npm run typecheck --workspace frontend` | OK |
| `npm test` | Exit 0 in 26 s: Vitest 86 passed (14 files), pytest 133 passed, Playwright 21 passed in Chrome |
| App data | `backend/data/shop.db` checksum `956518fb9cdef4ec` unchanged |
| Manual check in Chrome (user's dev server) | See the Build and Verify section for CR-04 |

### Issues found and fixed
- Two test mistakes: a wrong charger photo path in a new Vitest test, and a storage mock typed wrongly. Tests fixed.
- Found only in Chrome (jsdom does not lay out pages): the card link fills the card (`height: 100%`) and the card hides overflow, so the new button row was invisible. Fixed by making the card a flex column in `compare.css`.
- Found in Chrome: the compare action buttons stretched to the height of the "Replace with" field. Fixed with `align-items: flex-end`.
- Found at 390 px: prices ran together, the battery bar overlapped, and the selects overflowed (`.field select` has `min-width: 180px`). Fixed in `compare.css`; the compare panel now fits (342 of 342 px).

### Text for SUBMISSION.md (Submission checkpoint)
> **Own feature (E4): Product comparison.** On the store, press "Add to compare" on any two devices, then "Compare now". The compare page puts them side by side: photo, name, category, price in VND, condition grade and what it means, battery health (accessories say "No battery"), and stock or Sold out. You can remove a device, replace it from a list, or open its product page. The values always come from the current product data, and a device that is no longer in the store is taken out with a notice. The two picks are kept across a refresh.
