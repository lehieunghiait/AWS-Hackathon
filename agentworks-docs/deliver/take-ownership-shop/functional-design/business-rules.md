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

## Change Request CR-01 (Extras E1, approved 2026-12-05T07:47:34Z)

### Sorting (BR-13, E1.1)
| Rule | Definition |
|---|---|
| R-SORT-1 | Options: Featured (product id order, the default), Price low to high, Price high to low, Battery high to low, Battery low to high |
| R-SORT-2 | Sorting runs after search and filters on the same list; it never adds or removes products |
| R-SORT-3 | A product without a battery value (accessories) is placed after every product with one, in both battery orders; it is never treated as 0 % |
| R-SORT-4 | Equal values keep product id order (stable sort) |

### Stored cart (BR-14, E1.2)
| Rule | Definition |
|---|---|
| R-CART-1 | localStorage key `take-ownership-cart-v1` holds `[{"product_id": string, "quantity": integer}]` only, saved on every cart change and removed when the cart is empty |
| R-CART-2 | Loading keeps only entries with a non-empty `product_id` of at most 64 characters and a whole `quantity` from 1 to 999; repeated ids are added together (capped at 999); unreadable JSON or a non-array gives an empty cart and the stored value is replaced |
| R-CART-3 | Names, photos, prices and stock of restored lines come only from the backend quote; totals are never computed from stored data |
| R-CART-4 | Lines whose product is missing, sold out or above the current stock show the existing problem message; checkout stays disabled; the backend still refuses such orders (R-ORD-4, R-ORD-5) |
| R-CART-5 | The cart and the stored copy are cleared only after `POST /api/orders` succeeds |

### Customer details (BR-11, BR-12, E1.3)
| Rule | Check | Error |
|---|---|---|
| R-ORD-7 | Phone, after trimming, is exactly 10 ASCII digits and the first is `0` (pattern `0[0-9]{9}`) | 422, `"phone": "Enter a 10-digit phone number starting with 0"` |
| R-ORD-8 | Email, after trimming, has one `@`, no spaces, at least one character before the `@`, and a domain of two or more dot-separated non-empty labels (pattern `[^@\s]+@[^@\s.]+(\.[^@\s.]+)+`) | 422, `"email": "Enter an email like name@domain.com"` |

R-ORD-1 (all four fields required, with the existing empty-field messages) still applies first. The browser runs the same checks before sending, so the backend message is a fallback.

## Change Request CR-02 (Extras E2, approved 2026-12-05T08:05:05Z)

### Order status (BR-15, E2.1) - policy P-STATUS, flagged for the owner's confirmation
| From | Allowed to | Notes |
|---|---|---|
| New | Shipping, Cancelled | |
| Shipping | Completed, Cancelled | |
| Completed | (none) | Final |
| Cancelled | (none) | Final; never reopened |

| Rule | Check | Error |
|---|---|---|
| R-STATUS-1 | The new status is one of New, Shipping, Completed, Cancelled | 422, `"status": "Choose a valid status"` |
| R-STATUS-2 | The new status differs from the current one | 409, "This order is already Cancelled." |
| R-STATUS-3 | The move is in the table above | 409, "A New order cannot be changed to Completed." or "A Completed order is final and cannot be changed." |
| R-STATUS-4 | The row still has the status that was read (guarded update) | 409, "This order was changed at the same time. Reload the orders and try again." |

### Cancellation (BR-16, E2.2)
| Rule | Definition |
|---|---|
| R-CANCEL-1 | Status update and stock restoration run in one transaction |
| R-CANCEL-2 | Each order line adds its stored `quantity` back to its product's stock |
| R-CANCEL-3 | Only the request whose guarded update changed the row restores stock; repeated, stale or simultaneous requests get 409 and restore nothing |
| R-CANCEL-4 | If a line's product row is missing, the transaction is rolled back with 409 "The stock of ... could not be restored, so the order was not cancelled." A product delete (E3.2) must therefore be a soft delete |
| R-CANCEL-5 | Order lines, unit prices, subtotal, shipping fee and total are never changed |

### Order lookup (BR-17, E2.3)
| Rule | Definition |
|---|---|
| R-LOOKUP-1 | Remove spaces, dots and hyphens from the entered number; the result must match R-ORD-7, else 422 `"phone": "Enter a 10-digit phone number starting with 0"` |
| R-LOOKUP-2 | Return orders whose stored phone equals that number exactly, newest first |
| R-LOOKUP-3 | Each result has only code, status, created date, total and number of items |
| R-LOOKUP-4 | Read only |

## Change Request CR-03 (Extras E3)

### Admin overview (BR-18, E3.1)
| Rule | Definition |
|---|---|
| R-OVER-1 | Revenue = SUM(`orders.total`) over orders whose status is not Cancelled; 0 when there are none. The stored total already includes shipping; product prices are not read |
| R-OVER-2 | Order count = COUNT of every order, all statuses |
| R-OVER-3 | Running low = products with `stock <= LOW_STOCK_AT_MOST` (3), sold out included, ordered by stock, then id |
| R-OVER-4 | Read only |

### Product delete (BR-19, E3.2) - PROPOSED, not built
Soft delete through `products.archived_at`. Full design: `define/requirements/requirements.md` section 11, FR-E8.

## Change Request CR-04 (Extra E4, Product Comparison)

### Comparison (BR-20)
| Rule | Definition |
|---|---|
| R-COMP-1 | At most 2 product ids, all distinct; adding a picked id or a third id changes nothing |
| R-COMP-2 | Replace swaps one picked id for an id that is not picked; anything else changes nothing |
| R-COMP-3 | Only ids are stored (localStorage `take-ownership-compare-v1`); bad stored data reads as an empty list |
| R-COMP-4 | Every shown value comes from the current `GET /api/products` response; ids it does not list are dropped with a notice |
| R-COMP-5 | Battery: meter and percentage for devices with a value; "No battery (accessory)" for accessories; "Not recorded" for a device without a value |
