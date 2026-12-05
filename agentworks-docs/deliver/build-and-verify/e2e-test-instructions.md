# End-to-End Test Instructions

## What runs
`npm run test:e2e` (also the last part of `npm test`) runs Playwright Test with `playwright.config.ts`:
- **Browser**: installed Google Chrome (`use.channel: 'chrome'`), headless; no Playwright browser download
- **Servers**: Playwright starts both by itself, so nothing else has to run:
  - API: `uv run python backend/seed.py && uv run uvicorn app.main:create_app --factory --app-dir backend --port 8001` with `TO_DB_PATH=backend/data/e2e.db` (reset to the sample data first)
  - Store: Vite on port 5174 with `API_TARGET=http://127.0.0.1:8001` and `VITE_CACHE_DIR=node_modules/.vite-e2e`
  - `reuseExistingServer: false`; ports and the Vite cache folder differ from `npm run dev` (8000, 5173, `node_modules/.vite`), so the two can run at the same time (verified 2026-12-05T07:59:33Z; before CR-01 Vite 8's one-process-per-cache-folder lock made `npm test` fail while `npm run dev` was running)
- **Isolation**: the app database `backend/data/shop.db` is never opened by the tests

## Specs
| Project | Spec | Tests |
|---|---|---|
| `store` | `e2e/storefront.spec.ts` | 10 devices with photo, price, grade, battery, Sold out; search and filters; product page and add to cart; sold-out device cannot be added; picker stops at stock |
| `store` | `e2e/checkout.spec.ts` | Full purchase: add, change quantity in the cart, empty-field errors, place the order, `TO-` code and total, stock 6 to 4; shipping below 500.000 ₫ and removing a line |
| `store` | `e2e/cart-persistence.spec.ts` (Extra E1.2) | Cart and count survive a refresh with backend totals; corrupted storage loads an empty cart; missing product and above-stock lines block checkout until fixed; cart empty after an order and a refresh |
| `admin` (after `store`) | `e2e/orders.spec.ts` (Extras E2) | Ship, keep and cancel an order with confirmation; stock back once; repeated cancellation refused; customer lookup by phone with field errors, newest first, no names, empty state |
| `admin` (after `store`) | `e2e/admin.spec.ts` | Products table; add with field errors, then the store shows it; accessory battery disabled; edit grade, battery, price, stock, then the store shows it; orders table newest first with code, customer, total, status |

Every UI test collects browser console errors and uncaught page errors (failed Google Fonts downloads are ignored, since fonts may come from Google Fonts) and fails if any appear.

## Run
```bash
npm run test:e2e
```
Expected: 12 passed. On failure, open the trace: `npx playwright show-trace test-results/<test>/trace.zip`.
