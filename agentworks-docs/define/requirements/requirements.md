# Requirements: Take Ownership web shop

Detail level: **Lean**. Source of truth: `docs/requirements.md`, `docs/TECH_STACK.md`, `docs/BRAND.md`, `seed/seed-products.json`, `README.vi.md`. This document restates them as numbered, testable requirements and records the decisions taken in `requirement-verification-questions.md`. Where this file and `docs/` disagree, `docs/` wins.

## 0. Final Status (Submission checkpoint, 2026-12-05)

Sections 1-8 are the mandatory baseline as approved; their "Extras are out of scope" lines describe that baseline. Extras were added later only through approved change requests (sections 9-12).

| Scope | Status | Commit | Evidence |
|---|---|---|---|
| Mandatory, SC1-SC8 | Done, PASS | `8e82ad3`, `0b2d02c`, `cebb425`, `54f5648` | `deliver/build-and-verify/build-and-verify-summary.md`, "Final Regression" |
| CR-01: E1.1 sorting, E1.2 cart kept across refresh, E1.3 phone and email check | Done, 11 of 11 AC PASS | `22f31ab` | Section 9 |
| CR-02: E2.1 order status, E2.2 stock back on cancellation, E2.3 order lookup | Done, 9 of 9 AC PASS; policy P-STATUS still unconfirmed by the owner | `22f31ab` | Section 10 |
| CR-03: E3.1 admin overview | Done, 6 of 6 AC PASS | `3c090fd` | Section 11 |
| CR-03: E3.2 delete product | Not built (design FR-E8 only, deferred) | none (the title of `3c090fd` mentions deletion, but it has no deletion code) | Section 11 |
| CR-04: E4 product comparison | Done, 7 of 7 AC PASS | `848dced` | Section 12 |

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
- **BR-8 Order**: has an order code (BR-9), customer name, phone, email and address, lines (product, quantity, unit price at purchase time), shipping fee, total, status and created date. A new order starts as New. Valid statuses: New, Shipping, Completed, Cancelled. Changing status is out of scope (in the baseline; later added by E2.1, BR-15).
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

## 9. Change Request CR-01: Extras group E1 (approved, done, committed in `22f31ab`)

**Status**: proposed 2026-12-05T07:37:58Z; approved 2026-12-05T07:47:34Z (E1.1, E1.2, E1.3); implemented and verified 2026-12-05T07:59:33Z; committed in `22f31ab` (evidence: `deliver/build-and-verify/build-and-verify-summary.md`, section "Change Request CR-01 Verification"). Source: the first three items under "Extras, if there's time" in `docs/requirements.md`.

**Basis**: the mandatory part is verified (Build and Verify 2026-12-05T07:27:00Z: 8 of 8 success criteria PASS, `npm test` exit 0). If CR-01 is approved, FR-E1 to FR-E3 replace "The cart lives in browser memory" in FR-4 and assumptions 1 and 2 in `requirement-verification-questions.md`. Every other requirement and business rule stays as it is: shipping, stock, the order transaction, product validation, seed data and API shapes (the only API change is two new 422 field messages).

### FR-E1 Product sorting (E1.1)
- The home page gets a "Sort by" select: Featured (default, product id order as today), Price: low to high, Price: high to low, Battery: high to low, Battery: low to high.
- Sorting applies to the result of search and filters; it never adds or removes products.
- Products without a battery (accessories) come after every device in both battery orders; they are never treated as 0 %.
- Equal values keep product id order. "Clear filters" also resets the sort to Featured.
- Browser only, on the product list the store already loads; no API change.

| ID | Acceptance criterion |
|---|---|
| AC-E1-1 | Price low to high on the 10 sample devices starts with Sạc USB-C 20 W (190.000 ₫) and ends with MacBook Air M1 (14.900.000 ₫); high to low is the reverse |
| AC-E1-2 | Category Phone with price low to high shows Fairphone 4, Google Pixel 6, iPhone 13 Pro, in that order |
| AC-E1-3 | Battery high to low starts with iPad 10.2 inch thế hệ 9 (95 %); low to high starts with Fairphone 4 (61 %); in both, the two accessories come last |

### FR-E2 Cart kept across a browser refresh (E1.2)
- The cart is saved in the browser's localStorage under one key, holding only product ids and quantities. Names, photos, prices and stock always come from the backend through the existing cart quote; stored values are never used for money.
- Loading is defensive: unreadable JSON, a wrong shape, or quantities that are not whole numbers of at least 1 are dropped, repeated product ids are added together, and if nothing valid is left the cart starts empty. Stored data never crashes the app.
- A stored line whose product no longer exists, is sold out, or has less stock than the stored quantity shows the existing problem message in the cart; checkout stays disabled until it is fixed; the backend still refuses such orders.
- The header count is right straight after a refresh. The cart, and the stored copy, are cleared only after an order is created.

| ID | Acceptance criterion |
|---|---|
| AC-E2-1 | Add 2 units and refresh: the header still shows 2 and the cart shows the line with totals from the backend |
| AC-E2-2 | A corrupted stored value: the page loads with an empty cart and no console error |
| AC-E2-3 | A stored quantity above the current stock (5 iPhone 13 Pro, stock 3): the cart shows "Only 3 left" and checkout is disabled |
| AC-E2-4 | After a successful order, refresh: the cart stays empty and no second order is created |

### FR-E3 Phone and email check at checkout (E1.3)
- Phone: exactly 10 ASCII digits, the first one `0` (for example `0901234567`). Message: "Enter a 10-digit phone number starting with 0".
- Email: looks like `name@domain.com`: one `@`, no spaces, at least one character before the `@`, and a domain with a dot that has characters on both sides. Message: "Enter an email like name@domain.com".
- Checked in the browser (message under the field, nothing sent) and again by the backend (422 naming the field, no order, no stock change). Values are trimmed first. All four fields stay required with the current empty-field messages.

| ID | Acceptance criterion |
|---|---|
| AC-E3-1 | `0901234567` and `buyer@example.com` are accepted when the other fields are filled |
| AC-E3-2 | Phones `9012345678`, `090123456`, `09012345678`, `09012abc67`, `+84901234567`, `090 123 4567` and `0９01234567` (full-width digit) are refused |
| AC-E3-3 | Emails `buyer`, `buyer@`, `@example.com`, `buyer@example`, `buyer@.com` and `buy er@example.com` are refused |
| AC-E3-4 | A direct API order with an invalid phone or email gets 422 naming the field; no order is stored and the stock is unchanged |

### Business rules added if approved
- **BR-11 Phone**: exactly 10 ASCII digits starting with `0`.
- **BR-12 Email**: `name@domain.tld` shape as above.
- **BR-13 Sort order**: as FR-E1; missing battery always last; ties by product id.
- **BR-14 Stored cart**: product ids and quantities only; the backend is the source of every price, stock and total.

### Not selected in CR-01
E2 (order status, stock restoration, order lookup), E3 (admin overview, delete product) and E4 (own feature) stay out of scope. Their dependencies are recorded in `define/plans/execution-plan.md`, section "Change Request CR-01".

## 10. Change Request CR-02: Extras group E2

**Status**: approved 2026-12-05T08:05:05Z by the user's message, which defines E2.1, E2.2 and E2.3 and asks for their implementation (no separate proposal round); implemented and verified 2026-12-05T08:26:23Z; committed in `22f31ab`. The status transition policy below is the proposed safe default and is **flagged for the owner's confirmation**. Acceptance criteria are numbered by Extra id (AC-E2.1-n and so on); the AC-E1-n to AC-E3-n ids in section 9 belong to FR-E1 to FR-E3 of CR-01.

### FR-E4 Order status in admin (E2.1)
- The owner changes an order's status from the admin orders table. The backend checks the status name and the policy, saves the change in SQLite and returns the order with its allowed next statuses; the table shows only those moves.
- **Transition policy P-STATUS (flagged)**: New to Shipping or Cancelled; Shipping to Completed or Cancelled; Completed and Cancelled are final. Not allowed: New straight to Completed, going back (Shipping to New), reopening a cancelled order, cancelling a completed order, and "changing" to the same status.
- Open choices for the owner: allow New to Completed (for example a pick-up in the shop); allow reopening a cancelled order (this would need a new stock check and stock decrease, so it is not offered).

| ID | Acceptance criterion |
|---|---|
| AC-E2.1-1 | New to Shipping to Completed is saved, shown in the table and still there after a restart |
| AC-E2.1-2 | Moves outside P-STATUS and same-status moves get 409 with a plain message and change nothing; an unknown status gets 422; an unknown order gets 404 |

### FR-E5 Stock back on cancellation (E2.2)
- Moving to Cancelled and putting every line's original quantity back in stock happen in one database transaction. Prices and totals of the order are never recalculated.
- A guarded status update (it only changes the row if the status is still the one that was read) makes repeated or simultaneous cancellations restore stock once; the others get 409 and change nothing.
- If any line cannot be restored, the whole cancellation is rolled back. A later product delete (E3.2) must keep the product row (soft delete) so this path keeps working; otherwise the cancellation is refused, not half done.
- The admin asks for confirmation before cancelling ("Cancel TO-000001? Its items go back in stock.").

| ID | Acceptance criterion |
|---|---|
| AC-E2.2-1 | Cancelling a New or Shipping order restores each line by its quantity (example: 3 chargers, 2 Pixel 6, 2 Fairphone 4: stock 27, 6, 0 back to 30, 8, 2) |
| AC-E2.2-2 | A second cancellation, a cancellation based on a stale status, and six simultaneous cancellations restore the stock once |
| AC-E2.2-3 | When a line cannot be restored, the order stays in its old status and no stock changes |
| AC-E2.2-4 | Lines, unit prices, subtotal, shipping and total are unchanged by the cancellation, also after a later price change |

### FR-E6 Customer order lookup (E2.3)
- A store page (header link "Order lookup") takes a phone number. Spaces, dots and hyphens are removed; the rest must be a valid phone (BR-11); orders whose stored phone is exactly that number are returned, newest first.
- Only the order code, date, number of items, total and status are returned: no name, email, address, phone or lines. Nothing is changed. No sign-in, no external service.
- The page shows loading, error (field message or request error with Try again) and empty ("No orders found for ...") states.

| ID | Acceptance criterion |
|---|---|
| AC-E2.3-1 | A phone with 2 orders shows exactly those 2, newest first, with code and status; other customers' orders and details do not appear |
| AC-E2.3-2 | `090 123 4567`, `090-123-4567`, `090.123.4567` find the orders of `0901234567`; a 9-digit number is refused; a number with no orders shows the empty state |
| AC-E2.3-3 | A lookup changes no order and no stock |

### Business rules added
- **BR-15 Status policy**: P-STATUS above (flagged).
- **BR-16 Cancellation**: one transaction, restore once, roll back on any failure, history unchanged.
- **BR-17 Lookup**: exact match on the normalized phone; minimal fields; read only.

### Not selected
E3 (admin overview, delete product) and E4 (own feature) stay out of scope.

## 11. Change Request CR-03: Extras group E3

**Status**: E3.1 approved by the user's message on 2026-12-05 (the message defines E3.1 and asks for it first); implemented and verified 2026-12-05T08:36:37Z; committed in `3c090fd`. **E3.2 is PROPOSED, not approved, and was not built (deferred at the Submission checkpoint)**: the message allows E3.2 only if its data integrity approach is approved and asks for the design to be documented and reviewed before coding. The design below is that proposal; no E3.2 code exists.

### FR-E7 Admin overview (E3.1)
- New admin page "Overview" (`/admin/overview`, first link in the admin nav) reading `GET /api/admin/overview`. Every number comes from the backend; nothing is mocked or computed in the browser.
- **Revenue**: the sum of the `total` stored on each order whose status is not Cancelled (New, Shipping, Completed). The stored total already includes shipping. Current product prices are never used.
- **Order count**: every order, whatever its status (Cancelled included). The message allows the organizer to say otherwise; no other instruction was given.
- **Running low**: devices with stock ≤ 3 (`LOW_STOCK_AT_MOST` in `rules.py`), sold out (0) included, lowest stock first, then by id. Each row links to the product's edit page.
- **Current after changes**: the page refetches on every visit, and placing an order, changing an order status and saving a product all refresh it.
- **Empty states**: no orders gives `0 ₫`, `0` and "No orders yet."; only cancelled orders gives `0 ₫` revenue; no low-stock devices gives "No devices are running low."

| ID | Acceptance criterion |
|---|---|
| AC-E3.1-1 | Revenue is the sum of stored totals with shipping, for New, Shipping and Completed orders (example: 190.000 + 30.000 shipping and 4.900.000 with free shipping give 5.120.000 ₫) |
| AC-E3.1-2 | After a product price change, revenue still uses the stored order total (2 chargers: 410.000 ₫ before and after a price change to 990.000 ₫) |
| AC-E3.1-3 | Cancelled orders are left out of revenue but counted in the order count |
| AC-E3.1-4 | Running low lists stock ≤ 3, sold out included, lowest first; stock 4 is not listed; the list follows orders, cancellations and stock edits |
| AC-E3.1-5 | No orders, zero revenue and no low-stock devices each show a clear state |
| AC-E3.1-6 | In the browser, revenue, order count and running low follow a new order and a cancellation made in the admin, without a reload |

### FR-E8 Delete a product (E3.2) - PROPOSED design, not built (deferred)
**Approach: soft delete (archive).** A nullable `archived_at` column on `products`. Delete sets it; the row stays. Rejected alternative: a real `DELETE` row. `order_lines.product_id` points to `products.id`, and E2.2 cancellation (R-CANCEL-4) needs the row to put stock back. A real delete would break both.

| Area | Proposed behaviour |
|---|---|
| API | `DELETE /api/products/{id}` sets `archived_at` only when it is still empty (guarded update). Returns 204. An unknown or already deleted id gets 404 "This device was not found." |
| Catalog | `GET /api/products` and `GET /api/products/{id}` leave out archived products, so they disappear from the store, the product page (404 state) and the admin products table. `PUT` on an archived product gets 404 |
| New orders | `load_products` for quote and order skips archived rows, so a stale or stored cart line (E1.2) gets the existing `not_found` problem: "A product in your cart is no longer available." The order is refused with 409 and nothing is written. The guarded stock decrease also checks `archived_at IS NULL`, so a delete that lands during checkout rolls the order back |
| Order history | `order_lines` already store `product_name` and `unit_price`. Admin orders, confirmation and lookup read only those, so they are unchanged |
| Cancellation | `restore_stock` updates by id with no archive filter, so stock goes back to the retained row and the product stays hidden |
| Overview (E3.1) | Running low leaves out archived products, since they are no longer for sale. Revenue and order count are unchanged |
| Product ids | `next_product_id` still reads every id, archived ones too, so a deleted id is never reused |
| Seed reset | `npm run seed` drops and recreates every table, so the 10 sample products come back with no archived rows |
| Existing database | `init_db` adds the column with `ALTER TABLE products ADD COLUMN archived_at TEXT` when it is missing, so `backend/data/shop.db` keeps its data |
| Admin UI | A "Delete" button on each admin product row shows "Delete <name>? It leaves the store; past orders keep it." with "Yes, delete" and "Keep product". Nothing is sent until the owner confirms. After a delete, products, product, quote and overview are refreshed |
| Not offered | Undoing a delete, or listing deleted products |

Proposed acceptance criteria (AC-E3.2-1 to AC-E3.2-8): confirmation and Keep send nothing; a deleted product is gone from the store, the product page and the admin table; a repeated delete gets 404; a quote or order with it is refused with no stock or order change; existing orders still show its name, price and totals, and lookup still finds them; cancelling an order that holds it restores its stock and it stays hidden; the overview leaves it out of running low; seed reset restores the 10 products.

### Business rules added
- **BR-18 Overview**: revenue = sum of stored `orders.total` where status ≠ Cancelled; order count = all orders; running low = stock ≤ 3.
- **BR-19 Product delete (proposed)**: soft delete only; archived products are never sold, but are restored to by cancellation.

### Not selected
E4 (own feature) stays out of scope.

## 12. Change Request CR-04: Extra E4, own feature: Product Comparison

**Status**: approved by the user's message on 2026-12-05 (it names Product Comparison as the approved E4 feature); implemented and verified 2026-12-05T09:00:04Z; committed in `848dced`. Frontend only: no backend, checkout, cart or stock code changed.

### FR-E9 Product comparison (E4)
- Each store card has an "Add to compare" button. Up to two **distinct** devices can be picked. A second click on the same card takes it out ("✓ In compare"). When two are picked, the other cards show a disabled "Compare is full".
- A compare bar on the store page names the picked devices, with "Clear" and a link to `/compare`.
- `/compare` shows the devices side by side: photo (or the "No photo" placeholder), name (linked to the product page), category, price in VND, condition grade badge with its meaning, battery health, and stock or "Sold out".
- **Battery**: a meter with the percentage for laptops, phones and tablets. Accessories show "No battery (accessory)" and never a value. A device with no recorded value shows "Not recorded".
- **Remove and replace**: each column has "View details", "Remove" and a "Replace with" list. The list never offers a device that is already picked.
- **Fewer than two**: one picked gives one column plus an "Add one more device" picker. None gives an empty state with a picker and a link to the store.
- **Current data**: only product ids are kept (localStorage `take-ownership-compare-v1`, read safely, at most 2 distinct ids). Every value comes from `GET /api/products`, refetched when the page opens.
- **Deleted or missing products**: an id the store no longer lists is dropped from the comparison with the notice "A device you picked is no longer in the store, so it was taken out of the comparison." This covers a future soft delete (E3.2), a seed reset and stale stored ids.

| ID | Acceptance criterion |
|---|---|
| AC-E4-1 | Two distinct devices can be picked from the store; the same device is never added twice; a third is refused until one is removed |
| AC-E4-2 | The compare view shows photo or placeholder, name, category, VND price, grade with meaning, battery and stock or Sold out, with current API values |
| AC-E4-3 | An accessory shows "No battery (accessory)" with no meter and no percentage |
| AC-E4-4 | A device can be removed or replaced in place; the replace list excludes picked devices; each device links to its product page |
| AC-E4-5 | One or zero picked devices give a clear state with a way to add more |
| AC-E4-6 | A picked product the store no longer lists is removed with a notice; missing photo and battery data show placeholders |
| AC-E4-7 | Checkout, cart and stock behaviour are unchanged (all earlier tests pass) |

### Business rule added
- **BR-20 Comparison**: at most 2 distinct product ids; values only from the current product API; accessories never show a battery value.
