# Business Logic Model - take-ownership-shop

## 1. Architecture (per `docs/TECH_STACK.md`)

```mermaid
flowchart LR
    Browser["Chrome"] --> Web["React + TypeScript + Vite<br/>frontend/ port 5173"]
    Web -->|"proxy /api and /images"| Api["FastAPI on Python 3.12 via uv<br/>backend/ port 8000"]
    Api --> Core["SQLAlchemy Core<br/>no raw SQL"]
    Core --> Db[("SQLite file<br/>backend/data/shop.db")]
    Api --> Seed["seed/seed-products.json<br/>seed/images/"]
```

Text alternative: Chrome -> React app (Vite dev server, port 5173) -> proxy for `/api` and `/images` -> FastAPI (port 8000) -> SQLAlchemy Core -> SQLite file. FastAPI also reads the seed file and serves the photos.

| Part | Location | Contents |
|---|---|---|
| Root | `package.json`, `package-lock.json`, `pyproject.toml`, `uv.lock`, `.python-version`, `playwright.config.ts` | npm workspace `frontend/`; scripts `dev`, `seed`, `test`; `postinstall` runs `uv sync`; Python 3.12 |
| Backend | `backend/app/main.py` | `create_app(db_path)`: start-up init and seed, routers, `/images` static mount, error handlers |
| | `backend/app/db.py` | Tables, engine (foreign keys on), `init_db`, `reset_db`, seed loading |
| | `backend/app/models.py` | Pydantic request models |
| | `backend/app/rules.py` | Shipping, pricing and stock checks, customer and product validation |
| | `backend/app/routes/products.py`, `routes/orders.py` | JSON API |
| | `backend/seed.py` | `npm run seed` entry point |
| | `backend/tests/` | pytest |
| Frontend | `frontend/src/` | `pages/`, `components/`, `api.ts`, `cart.tsx`, `catalog.ts` (labels, filters), `money.ts` |
| | `frontend/tests/` | Vitest |
| E2E | `e2e/checkout.spec.ts` | Playwright Test, Chrome channel |

Commands:

| Command | Runs |
|---|---|
| `npm install` | npm packages for root and `frontend/`; `postinstall`: `uv sync` |
| `npm run dev` | `concurrently`: `uv run uvicorn app.main:app --app-dir backend --reload --port 8000` and `vite` (port 5173) |
| `npm run seed` | `uv run python backend/seed.py` |
| `npm test` | `vitest run` (frontend), then `uv run pytest`, then `playwright test`; stops with a failure code at the first failing suite |

## 2. Flows

### Browse, search and filter (FR-1, FR-2)
1. Home loads `GET /api/products` (all products, ordered by id).
2. The browser filters the list: name contains the search text (trimmed, lower-cased with Unicode rules) AND category matches (or "All") AND grade matches (or "All").
3. Cards show photo, name, price, grade badge, battery percentage (not for accessories) and "Sold out" when stock is 0. No match shows "No devices match your search."

### Product page and add to cart (FR-3, FR-4)
1. `GET /api/products/{id}`; 404 shows "This device was not found."
2. Picker range: 1 to `stock - quantity already in cart`. When that is 0 because of the cart, the button reads "All available units are in your cart"; when stock is 0 it shows "Sold out" and is disabled.
3. "Add to cart" adds `{product_id, quantity}` plus a display snapshot (name, image, price, stock) to the in-memory cart; the header count updates.

### Cart and quote (FR-4, D1)
1. The cart page sends `POST /api/cart/quote` with the cart lines whenever they change.
2. The backend loads the products and returns, per line, the current name, unit price, stock, line total and a `problem` (`null`, `sold_out`, `not_enough_stock`, `not_found`), plus subtotal, shipping fee, total and `can_order`.
3. The page shows those values; the quantity input is limited to the current stock; "Remove" drops a line; "Checkout" is enabled only when the cart is not empty and `can_order` is true.

### Checkout and order creation (FR-5 to FR-7)

```mermaid
flowchart TD
    A["Customer submits checkout form"] --> B{"Four fields filled in the browser?"}
    B -->|No| B1["Field errors shown, no request sent"]
    B -->|Yes| C["POST /api/orders, button disabled"]
    C --> D{"Backend: fields valid and items well formed?"}
    D -->|No| D1["422 field errors, nothing saved"]
    D -->|Yes| E["Begin transaction, read products"]
    E --> F{"Every product exists and stock is enough?"}
    F -->|No| F1["409 message, rollback, nothing saved"]
    F -->|Yes| G["Insert order New, set code TO-000001, insert lines, lower stock with guarded update"]
    G --> H{"Every stock update hit one row?"}
    H -->|No| F1
    H -->|Yes| I["Commit, 201 with the order"]
    I --> J["Clear cart, open confirmation page with code and total"]
```

Text alternative: browser checks the four fields; then `POST /api/orders`; backend validates (422 on failure); inside one transaction it checks products and stock (409 and rollback on failure), inserts the order with status New and its code, inserts the lines, lowers stock with a guarded update (409 and rollback if any update misses), commits and returns 201; the browser clears the cart and shows the confirmation.

Afterwards the frontend refreshes its product and order data, so the store and admin show the new stock and the new order at once.

### Confirmation (FR-6)
`/orders/{code}` loads `GET /api/orders/{code}` and shows the order code, the lines and the total. It also works after a refresh.

### Admin products (FR-8)
1. `/admin/products`: table from `GET /api/products` with id, photo, name, category, grade badge, battery, price, stock, and an Edit link; "Add product" opens `/admin/products/new`.
2. The form loads `GET /api/images` for the photo list ("No photo" plus each file). Choosing Accessory clears and disables the battery field.
3. Save sends `POST /api/products` (new) or `PUT /api/products/{id}` (edit). 422 field errors show next to the fields. On success the app refreshes the product data and returns to the table, so the store shows the change at once.

### Admin orders (FR-9)
`/admin/orders`: table from `GET /api/orders`, newest first (`id` descending), with code, created date and time, customer name with phone and email, total and status badge. No orders shows "No orders yet."

### Start-up, seed, persistence (FR-10, FR-12)
1. Backend start: open `backend/data/shop.db` (or `TO_DB_PATH`), create the folder if needed; if the `products` table is missing, create the tables and load the seed (R-SEED-1). Existing data is kept (R-SEED-2).
2. `npm run seed`: drop and recreate the tables and load the seed (R-SEED-3).
3. Photos: `/images/<file>` is served from `seed/images/`; the seed `image` path `images/x.jpg` becomes the URL `/images/x.jpg`. Products without a photo show a neutral placeholder. A Credits page shows `seed/images/CREDITS.md`, linked from the footer.

### Test isolation (FR-13, D6)
- pytest: each test builds `create_app(db_path=tmp_path / "test.db")`, so the app database is never opened.
- Playwright `webServer`: (1) `uv run python backend/seed.py` then uvicorn on port 8001 with `TO_DB_PATH=backend/data/e2e.db`; (2) Vite on port 5174 with `API_TARGET=http://127.0.0.1:8001`. `reuseExistingServer: false`. `use.channel = 'chrome'`.

## 3. API Contract

Base path `/api`, JSON, snake_case. Product JSON: `{id, name, category, grade, battery, price, stock, description, image}`.

| Method and path | Request | Success | Errors |
|---|---|---|---|
| `GET /api/health` | | 200 `{"status": "ok"}` | |
| `GET /api/products` | | 200 `[Product]` ordered by id | |
| `GET /api/products/{id}` | | 200 `Product` | 404 |
| `POST /api/products` | Product fields except `id` | 201 `Product` (new id) | 422 |
| `PUT /api/products/{id}` | Product fields except `id` | 200 `Product` | 404, 422 |
| `GET /api/images` | | 200 `["images/airpods-pro.jpg", ...]` sorted | |
| `GET /api/credits` | | 200 `{"markdown": "<CREDITS.md text>"}` | |
| `POST /api/cart/quote` | `{"items": [{"product_id", "quantity"}]}` | 200 `{lines: [{product_id, name, image, unit_price, quantity, stock, line_total, problem}], subtotal, shipping_fee, total, can_order}` | 422 |
| `POST /api/orders` | `{"customer": {name, phone, email, address}, "items": [{product_id, quantity}]}` | 201 `Order` | 422, 409 |
| `GET /api/orders` | | 200 `[Order]` newest first | |
| `GET /api/orders/{code}` | | 200 `Order` | 404 |
| `GET /images/{file}` | | 200 image file | 404 |

`Order`: `{code, customer_name, phone, email, address, lines: [{product_id, product_name, quantity, unit_price, line_total}], subtotal, shipping_fee, total, status, created_at}`.

Error body (all errors): `{"detail": {"message": "...", "fields": {...}}}` as defined in `business-rules.md`.

## 4. Change Request CR-02 additions (Extras E2)

| Method and path | Request | Success | Errors |
|---|---|---|---|
| `PATCH /api/orders/{code}/status` | `{"status": "Shipping"}` | 200 `Order` (with `next_statuses`) | 404, 409, 422 |
| `POST /api/orders/lookup` | `{"phone": "090 123 4567"}` | 200 `[{code, status, created_at, total, items}]` newest first | 422 |

Every `Order` now has `next_statuses`, the moves allowed by P-STATUS.

### Cancellation flow
```mermaid
flowchart TD
    A["PATCH status Cancelled"] --> B["Begin transaction, read order"]
    B --> C{"Order exists and move allowed?"}
    C -->|No| E1["404 or 409, nothing changed"]
    C -->|Yes| D["UPDATE status WHERE status is still the one read"]
    D --> F{"One row changed?"}
    F -->|No| E2["409 changed at the same time, rollback"]
    F -->|Yes| G["Add each line quantity back to its product stock"]
    G --> H{"Every product updated?"}
    H -->|No| E3["409 could not restore, rollback"]
    H -->|Yes| I["Commit, 200 with the order"]
```

Text alternative: read the order in a transaction; refuse unknown orders and moves outside the policy; update the status only if it is still the status that was read (else 409 and rollback); add each line's quantity back to stock (any missing product: 409 and rollback); commit.

## 5. Change Request CR-03 additions (Extras E3)

| Method and path | Body | Success | Errors |
|---|---|---|---|
| `GET /api/admin/overview` | none | 200 `{"revenue": int, "order_count": int, "low_stock_at_most": 3, "low_stock": [{"id", "name", "stock"}]}` | none (read only) |
| `DELETE /api/products/{id}` (PROPOSED, E3.2) | none | 204, sets `archived_at` | 404 unknown or already deleted |

The overview is three SQL reads on one connection: a sum of `orders.total` where status ≠ Cancelled, a count of orders, and products with stock ≤ 3. The browser does no calculation.

## 6. Change Request CR-04 (Extra E4, Product Comparison)

No API change. The Compare page reads the existing `GET /api/products` (query key `products`, refetched when the page opens) and joins it with the picked ids in the browser. Checkout, cart quote, orders and stock code are untouched.
