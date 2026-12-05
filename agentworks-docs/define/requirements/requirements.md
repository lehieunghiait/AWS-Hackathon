# Requirements: Take Ownership web shop

Detail level: **Lean**. Source of truth: `docs/requirements.md`, `docs/TECH_STACK.md`, `docs/BRAND.md`, `seed/seed-products.json`, `README.vi.md`. This document restates them as numbered, testable requirements and records the decisions taken in `requirement-verification-questions.md`. Where this file and `docs/` disagree, `docs/` wins.

## 1. Intent Check

| Item | Result |
|---|---|
| User request | Build the Take Ownership web shop with the AgentWorks workflow, in 90 minutes, using the fixed stack, without editing `docs/` or `seed/`, mandatory features first (full raw request in `agentworks-docs/audit.md`) |
| Request type | New Project (greenfield) |
| Scope estimate | Multiple Components: React frontend, FastAPI backend, SQLite data layer, tests |
| Complexity estimate | Moderate |
| Units of work | One |

## 2. Decisions from the Verification Questions

| # | Topic | Decision |
|---|---|---|
| Q1 | Interface language | English labels: categories Laptop, Phone, Tablet, Accessory; grades A Like new, B Light wear, C Visible wear, Parts For parts; statuses New, Shipping, Completed, Cancelled; "Sold out". Product names and descriptions stay in Vietnamese as in the seed |
| Q2 | Order code | `TO-` plus a 6-digit sequence number, for example `TO-000001` |
| Q3 | Admin entry point | "Admin" link in the store header, leading to `/admin/products` and `/admin/orders`; no sign-in |
| Q4 | AgentWorks document locations | Standard AgentWorks layout; `SUBMISSION.md` lists the paths of `requirements.md`, `execution-plan.md` and `audit.md` |
| Q5 | Security addon | Disabled |
| Q6 | Property Testing addon | Disabled |

Q1-Q4 had no written answer. The user approved the current scope and asked to continue, so the recommended option (A) was applied to each (see `audit.md`).

## 3. Functional Requirements

### Store

- **FR-1 Home page**: a grid of every product with photo, name, price, condition grade badge and battery percentage as a number. Accessories show no battery value. Sold-out products (stock 0) stay in the grid and show "Sold out".
- **FR-2 Search and filters**: search by product name (substring, case-insensitive, surrounding spaces ignored), filter by category and by grade. Search and both filters combine (AND). An empty result shows a clear message.
- **FR-3 Product page**: photo, name, description, price, grade badge with its meaning, battery bar with the percentage (not for accessories), stock, a quantity picker limited to 1..stock and an "Add to cart" button. A sold-out product shows "Sold out" and cannot be added.
- **FR-4 Cart**: the header on every page shows the number of units in the cart (sum of quantities). The cart page lets the customer change each quantity (1..stock) and remove lines, and shows subtotal, shipping and total. The cart lives in browser memory.
- **FR-5 Checkout**: the customer enters name, phone number, email and address and places the order; there is no online payment. All four fields are required; a field that is empty or only spaces shows an error next to it and no order is created. The submit button is disabled while the order is being placed, so one click creates at most one order.
- **FR-6 Confirmation**: after a successful order, a confirmation page shows the order code and the total. The cart is emptied.

### Backend order rules

- **FR-7 Order creation**: the backend validates the customer fields, that every product exists, that each quantity is a whole number of at least 1 and that it does not exceed the current stock. It takes prices from the database, computes subtotal, shipping and total, saves the order with status New and its lines with their unit prices, and lowers the stock, all in one transaction. Any failure returns an error and changes nothing.

### Admin

- **FR-8 Admin products**: a table of all products with name, category, grade, battery, price and stock. The owner can add a product and edit any field except the id. Validation follows BR-1 to BR-5. A product's photo is either none (the store shows a placeholder) or one of the files in `seed/images/`, chosen from a list; there is no upload. The store shows changes at once (next page load or navigation).
- **FR-9 Admin orders**: a table of orders, newest first, with order code, customer, total, status and created date.

### Data and commands

- **FR-10 Storage**: one SQLite file accessed through SQLAlchemy Core (no raw SQL). A new database loads the 10 products from `seed/seed-products.json` by itself, with id, name, category, grade, battery, price, stock, description and image unchanged, and no orders. Data survives a browser refresh and an app restart.
- **FR-11 Photos**: the backend serves the files in `seed/images/`; the seed `image` field is a path relative to `seed/`. The store shows a credit line linking to `seed/images/CREDITS.md`, which stays with the photos.
- **FR-12 Commands** from the repo root: `npm install` (its `postinstall` runs `uv sync`), `npm run dev` (backend and frontend together), `npm run seed` (resets products to the seed data and deletes every order), `npm test` (all tests, fails if any fails).
- **FR-13 Tests**: Vitest frontend unit tests; pytest backend unit tests including shipping and stock; one Playwright Test E2E in `e2e/` that places an order, starts the app itself and runs in installed Google Chrome (`channel: 'chrome'`). Tests use their own database and never change the app data.

## 4. Business Rules

- **BR-1 Category**: Laptop, Phone, Tablet, Accessory. Stored as the seed slugs `laptop`, `dien-thoai`, `may-tinh-bang`, `phu-kien`; shown with the English names.
- **BR-2 Condition grade**: A (Like new), B (Light wear), C (Visible wear), Parts (For parts). Required for every product. Each grade has its own badge color.
- **BR-3 Battery**: an integer from 0 to 100, required for Laptop, Phone and Tablet; Accessory has none (stored as null).
- **BR-4 Price**: a whole number of VND greater than 0. Shown only in the frontend, formatted like `190.000 ₫`.
- **BR-5 Stock**: a whole number of 0 or more. Name is required; description may be empty.
- **BR-6 Shipping**: free when the subtotal is at least `500.000 ₫`, otherwise `30.000 ₫`. Total = subtotal + shipping. These rules live in one place in the backend.
- **BR-7 Stock on purchase**: a sold-out product, or a quantity above the stock, cannot be bought. Placing an order lowers each product's stock by the quantity bought. Adding to the cart does not reserve stock.
- **BR-8 Order**: has an order code (BR-9), customer name, phone, email and address, lines (product, quantity, unit price at purchase time), shipping fee, total, status and created date. A new order starts as New. Valid statuses: New, Shipping, Completed, Cancelled. Changing status is out of scope.
- **BR-9 Order code**: `TO-` plus a 6-digit zero-padded sequence number, for example `TO-000001`.
- **BR-10 Product id**: seed ids are kept. New products continue the pattern `d11`, `d12`, and so on.

## 5. Non-Functional Requirements

- **NFR-1 Stack**: exactly as `docs/TECH_STACK.md` (Node 22.12+, TypeScript, React, Vite in `frontend/`; Python 3.12, uv, FastAPI in `backend/`; `pyproject.toml` and `uv.lock` at the root; npm workspace for `frontend/`). Python runs through `uv run`; packages are added with `uv add`. Popular libraries over custom code.
- **NFR-2 Local only**: runs with `npm run dev` without an internet connection, except fonts from Google Fonts. Local URL: http://localhost:5173 (frontend); backend on port 8000.
- **NFR-3 Brand**: Instrument Sans for headings and body, Instrument Serif for a tagline, JetBrains Mono for numbers, prices and codes. Colors and text pairs from `docs/BRAND.md`; page background `#F0F4F5`, white rounded panels with no outline; no one-edge borders or top-of-page rules; few gradients; darkened Sea Green and Marigold for small text. Plain short labels, no exclamation marks, money always with its currency.
- **NFR-4 Quality**: no errors in the browser console; loading, empty and error states on pages that load data; field errors next to the fields; stable `data-testid` attributes on interactive elements.
- **NFR-5 Source of truth**: the backend owns prices, stock and order totals; the frontend never computes a total for saving.

## 6. Out of Scope

- Every item under "Extras, if there's time" in `docs/requirements.md`: sorting, cart persistence across refresh, phone and email format checks, product deletion, order status changes and stock restoration, order lookup, admin overview, a custom feature. They may be added later only through an approved scope change.
- Not needed per the brief: sign-in, online payment, discount codes, per-device serial numbers, image upload, email, dark mode, a phone layout, deployment.

## 7. Success Criteria Traceability

| SC | Criterion (docs/requirements.md) | Requirements |
|---|---|---|
| 1 | `npm install` + `npm run dev` start the app; home shows the 10 devices with the right photo, price, grade, battery | FR-1, FR-10, FR-11, FR-12 |
| 2 | Search by name and the category and grade filters give the right results | FR-2 |
| 3 | End-to-end purchase; order code shown; stock goes down; order shows in admin | FR-3 to FR-7, FR-9 |
| 4 | Shipping and total follow the rules; sold-out and above-stock quantities can't be bought | BR-6, BR-7, FR-7 |
| 5 | Owner adds and edits products, including grade and battery; store shows the change at once | FR-8, BR-1 to BR-5 |
| 6 | Changes survive a restart; `npm run seed` restores the sample data | FR-10, FR-12 |
| 7 | `npm test` passes with shipping and stock tests; no console errors | FR-13, NFR-4 |
| 8 | Interface follows `docs/BRAND.md` | NFR-3 |

## 8. Summary

A local two-part web shop: a store (grid with search and filters, product page, in-memory cart, checkout with four required fields, confirmation) and an admin area (products add and edit, orders list), backed by a FastAPI JSON API over one SQLite file that seeds itself from the 10 sample devices. The backend owns the shipping rule (free from `500.000 ₫`, else `30.000 ₫`) and the stock rule (no sold-out or above-stock purchases, stock drops on order), both covered by pytest. Vitest and one Playwright Chrome E2E complete the test suite run by `npm test`. Extras are out of scope.
