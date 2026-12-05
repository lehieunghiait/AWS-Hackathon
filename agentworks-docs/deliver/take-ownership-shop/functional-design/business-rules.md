# Business Rules - take-ownership-shop

All money is an integer number of VND. Shipping and stock rules live in `backend/app/rules.py` only, with pytest tests in `backend/tests/`. The frontend shows what the backend returns and never computes a total for saving.

## Money and Shipping (BR-4, BR-6)

| Rule | Definition |
|---|---|
| R-MONEY-1 | `line_total = unit_price * quantity`, `subtotal = sum(line_total)` |
| R-SHIP-1 | `shipping_fee = 0` when `subtotal >= 500000`, otherwise `30000` |
| R-SHIP-2 | `total = subtotal + shipping_fee` |
| R-MONEY-2 | Shown only in the frontend as `Intl.NumberFormat('vi-VN')` + non-breaking space + `₫`, for example `190.000 ₫`; numbers in JetBrains Mono |

Test cases: subtotal 499.999 gives shipping 30.000; 500.000 gives 0; 600.000 gives 0; one charger (190.000) gives total 220.000.

## Stock (BR-7)

| Rule | Definition |
|---|---|
| R-STOCK-1 | A product with `stock = 0` is sold out: the store shows "Sold out" and cannot add it to the cart |
| R-STOCK-2 | The quantity of a product in the cart is limited to its stock (product page picker max = stock minus what is already in the cart; cart quantity max = stock) |
| R-STOCK-3 | The backend rejects an order when any line's quantity is above the current stock or the product is sold out |
| R-STOCK-4 | A successful order lowers each product's stock by the quantity bought, in the same transaction as the order insert, with a guarded update (`WHERE stock >= quantity`) |
| R-STOCK-5 | A failed order changes nothing: no order, no lines, no stock change |
| R-STOCK-6 | Adding to the cart does not reserve stock |

Test cases: stock 0 cannot be ordered; stock 3 and quantity 4 is rejected with stock still 3; stock 3 and quantity 2 is accepted with stock 1 left; an order with one valid and one invalid line is rejected and both stocks stay unchanged.

## Order Request Validation (FR-5, FR-7)

Request: `customer {name, phone, email, address}`, `items [{product_id, quantity}]`.

| Rule | Check | Error |
|---|---|---|
| R-ORD-1 | `name`, `phone`, `email`, `address` are strings; after trimming none is empty; each at most 200 characters (address 500) | 422, field error per field, for example `"name": "Enter your name"` |
| R-ORD-2 | `items` has at least one line; each `quantity` is a whole number of at least 1 | 422 |
| R-ORD-3 | Lines with the same `product_id` are merged by adding the quantities | (no error) |
| R-ORD-4 | Every `product_id` exists | 409, "A product in your cart is no longer available." |
| R-ORD-5 | Stock is enough for every merged line (R-STOCK-3) | 409, for example "Only 3 left of iPhone 13 Pro." or "Dell XPS 13 is sold out." |
| R-ORD-6 | On success: status `New`, `created_at` now (UTC), `code` = `TO-` + 6-digit id, lines with name and unit price from the database | 201 with the full order |

Phone and email format checks are an Extra and are not applied.

## Product Validation (FR-8, BR-1 to BR-5, BR-10)

Applied on create and update by `validate_product()` in `rules.py`. All fields except `id` are sent on both.

| Field | Rule | Error message |
|---|---|---|
| `name` | Trimmed, 1-120 characters | "Enter a name" |
| `category` | One of `laptop`, `dien-thoai`, `may-tinh-bang`, `phu-kien` | "Choose a category" |
| `grade` | One of `A`, `B`, `C`, `Parts` | "Choose a grade" |
| `battery` | Laptop, phone, tablet: whole number 0-100. Accessory: must be empty (null) | "Enter battery health from 0 to 100" / "Accessories have no battery" |
| `price` | Whole number of at least 1 | "Enter a price above 0" |
| `stock` | Whole number of 0 or more | "Enter a stock of 0 or more" |
| `description` | Trimmed, up to 1000 characters, may be empty | "Keep the description under 1000 characters" |
| `image` | Null, or one of the `images/<file>.jpg` paths found in `seed/images/` | "Choose a photo from the list" |

New product id: the highest number among ids shaped `d<number>` plus 1, padded to at least 2 digits (`d11`). The id cannot be changed on update.

## Seed and Reset (FR-10, FR-12)

| Rule | Definition |
|---|---|
| R-SEED-1 | On backend start, when the database has no `products` table, create the tables and insert the 10 seed products unchanged; no orders |
| R-SEED-2 | On later starts, keep the existing data (persistence across restarts) |
| R-SEED-3 | `npm run seed` drops and recreates all tables, then inserts the seed products: products return to the sample data and every order is deleted; order codes start again at `TO-000001` |
| R-SEED-4 | The database file is `backend/data/shop.db`; the `TO_DB_PATH` environment variable points tests at another file |

## Error Handling

All API errors use one body shape: `{"detail": {"message": "<sentence for the user>", "fields": {"<field>": "<message>"}}}` (`fields` only for validation errors).

| Case | Status | Frontend behavior |
|---|---|---|
| Field validation (our checks or FastAPI type errors, converted by an exception handler) | 422 | Message next to each field; form stays filled |
| Product or order not found | 404 | Page shows "not found" with a link back to the store |
| Stock problem or missing product at checkout | 409 | Message above the form with a link to the cart; cart quote shows the problem line |
| Unexpected server or network error | 500 / fetch error | Error panel with a retry button; nothing is saved |

## Tone for Messages

Short plain sentences, no exclamation marks, money always with `₫` (`docs/BRAND.md`).
