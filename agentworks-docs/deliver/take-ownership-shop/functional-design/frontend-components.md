# Frontend Components - take-ownership-shop

React + TypeScript + Vite in `frontend/`. Libraries: `react-router` (routes), `@tanstack/react-query` (API calls and refresh), `react-hook-form` (forms). Interface labels in English (Q1); product names and descriptions as stored.

## Routes and Pages (`frontend/src/pages/`)

| Route | Page | Data | Purpose |
|---|---|---|---|
| `/` | `Home` | `products` | Tagline, search box, category and grade filters, product grid |
| `/products/:id` | `Product` | `product(id)` | Photo, description, price, grade and meaning, battery bar, stock, quantity picker, add to cart |
| `/cart` | `Cart` | `quote(lines)` | Lines with quantity and remove, subtotal, shipping, total, Checkout button |
| `/checkout` | `Checkout` | `quote(lines)` | Form (name, phone, email, address), order summary, Place order |
| `/orders/:code` | `Confirmation` | `order(code)` | "Order placed", order code, lines, total |
| `/admin/products` | `AdminProducts` | `products` | Product table, Add product, Edit links |
| `/admin/products/new`, `/admin/products/:id/edit` | `AdminProductForm` | `product(id)`, `images` | Add or edit form |
| `/admin/orders` | `AdminOrders` | `orders` | Orders table, newest first |
| `/credits` | `Credits` | `credits` | Photo credits from `seed/images/CREDITS.md` |
| `*` | `NotFound` | | Link back to the store |

## Component Tree (`frontend/src/components/`)

```
App (QueryClientProvider, CartProvider, BrowserRouter)
+-- Layout
    +-- Header: brand name, links Store / Admin, CartLink with unit count
    +-- <page>
    |   +-- ProductCard: photo, name, Money, GradeBadge, BatteryInfo, SoldOut
    |   +-- GradeBadge: grade code + meaning, color per grade
    |   +-- BatteryInfo: percentage number, optional bar; nothing for accessories
    |   +-- Money: formatted VND in JetBrains Mono
    |   +-- QuantityInput: minus, number, plus, limited to min..max
    |   +-- StatusBadge: order status color
    |   +-- StateMessage: loading, empty and error states (error has Retry)
    +-- Footer: photo credit line linking to /credits
```

## State

| State | Where | Notes |
|---|---|---|
| Cart lines `{product_id, quantity, name, image, price, stock}` | `cart.tsx`: React context + `useReducer` | In memory only (persistence across refresh is an Extra). Actions: `add` (merges, caps at stock), `setQuantity` (1..stock), `remove`, `clear`. `unitCount` = sum of quantities |
| Server data | React Query keys `products`, `product/<id>`, `images`, `orders`, `order/<code>`, `quote/<lines>`, `credits` | After an order: invalidate `products`, `product`, `orders`. After a product save: invalidate `products`, `product` |
| Filters | `Home` local state | `search`, `category` (`all` or slug), `grade` (`all` or code) |

Pure helpers with Vitest tests: `filterProducts()` and the labels in `catalog.ts`, `formatVnd()` in `money.ts`, the cart reducer in `cart.tsx`.

## Forms and Validation

**Checkout** (`react-hook-form`): name, phone, email, address, each required after trimming, with an error under the field ("Enter your name", "Enter your phone number", "Enter your email", "Enter your address"). On submit the button is disabled and reads "Placing order..."; 422 field errors from the backend are set on the fields; 409 shows the message above the form with a link to the cart. On success: clear the cart, open `/orders/<code>`.

**Admin product form**: name (text), category (select), grade (select showing the meaning), battery (number 0-100, disabled and empty for Accessory), price (number, VND), stock (number), description (textarea), photo (select: "No photo" plus `GET /api/images`, with a preview). Browser checks mirror `business-rules.md`; the backend's 422 field errors are shown under the fields.

## API Module (`frontend/src/api.ts`)

`request<T>(path, init)` wraps `fetch` with JSON headers. A non-2xx response throws `ApiError {status, message, fields}` read from `detail`. Functions: `getProducts`, `getProduct`, `createProduct`, `updateProduct`, `getImages`, `getCredits`, `quoteCart`, `createOrder`, `getOrders`, `getOrder`. Vite proxies `/api` and `/images` to `API_TARGET` (default `http://127.0.0.1:8000`).

## Brand Tokens (`frontend/src/index.css`, from `docs/BRAND.md`)

| Token | Value | Use |
|---|---|---|
| `--sea-green` | `#06D6A0` | Primary buttons (Midnight text), grade A, battery 80 and above |
| `--marigold` | `#FFC145` | Grade B, status Shipping, battery 50-79 |
| `--coral` | `#F78C6B` | Grade C, battery below 50 |
| `--cerulean` | `#118AB2` | Grade Parts, status New, information (white text) |
| `--raspberry` | `#EF476F` | Sold out, errors, status Cancelled (white text) |
| `--midnight` | `#073B4C` | Text on light backgrounds |
| `--sea-mist` | `#CDD8DB` | Text on dark backgrounds, placeholders, bar track |
| `--sea-green-ink` / `--marigold-ink` / `--cerulean-ink` | `#037A5B` / `#8A5A00` / `#0A6A8A` | Darkened colors for small text and links on light backgrounds |
| `--page` | `#F0F4F5` | Page background |
| `--panel` | `#FFFFFF` | Cards and panels: rounded (12-16 px), no outline, no one-edge borders |

Fonts from Google Fonts in `index.html`: Instrument Sans (headings, body), Instrument Serif (home tagline), JetBrains Mono (prices, battery numbers, stock numbers, order codes, ids), each with a system fallback so the app works offline. Light mode only; desktop layout only. Plain labels, no exclamation marks, money always with `₫`.

## Test Ids (`{component}-{element-role}`)

| Element | `data-testid` |
|---|---|
| Header cart link and count | `header-cart-link`, `header-cart-count` |
| Home search, category filter, grade filter | `home-search-input`, `home-category-select`, `home-grade-select` |
| Product card (with `data-product-id`), its link, Sold out label, battery | `product-card`, `product-card-link`, `product-card-sold-out`, `product-card-battery` |
| Product page quantity, add button, stock | `product-quantity-input`, `product-add-button`, `product-stock` |
| Cart line (with `data-product-id`), quantity, remove, totals, checkout | `cart-line`, `cart-line-quantity-input`, `cart-line-remove-button`, `cart-subtotal`, `cart-shipping`, `cart-total`, `cart-checkout-button` |
| Checkout fields, field errors, submit, form error | `checkout-name-input`, `checkout-phone-input`, `checkout-email-input`, `checkout-address-input`, `checkout-<field>-error`, `checkout-submit-button`, `checkout-form-error` |
| Confirmation code and total | `confirmation-order-code`, `confirmation-total` |
| Admin product rows, add, edit, form fields, save | `admin-product-row`, `admin-product-add-button`, `admin-product-edit-link`, `product-form-<field>-input`, `product-form-save-button` |
| Admin order rows and code | `admin-order-row`, `admin-order-code` |
