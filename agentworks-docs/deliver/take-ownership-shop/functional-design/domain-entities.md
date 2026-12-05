# Domain Entities - take-ownership-shop

## Entities

- **Product**: a device or accessory for sale, with its condition grade, battery health, price and stock.
- **Order**: one purchase by one customer, with the customer details, money totals, status and created date.
- **OrderLine**: one product inside an order, with the quantity and the unit price at purchase time.

## Relationships

- An Order has one or more OrderLines.
- A Product appears in zero or more OrderLines. Each OrderLine also keeps the product name and unit price, so an order reads the same after the product is edited.

```mermaid
erDiagram
    PRODUCT ||--o{ ORDER_LINE : "sold in"
    ORDER ||--|{ ORDER_LINE : contains
    PRODUCT {
        string id PK
        string name
        string category
        string grade
        int battery
        int price
        int stock
        string description
        string image
    }
    ORDER {
        int id PK
        string code UK
        string customer_name
        string phone
        string email
        string address
        int subtotal
        int shipping_fee
        int total
        string status
        string created_at
    }
    ORDER_LINE {
        int id PK
        int order_id FK
        string product_id FK
        string product_name
        int quantity
        int unit_price
    }
```

Text alternative: PRODUCT 1 to many ORDER_LINE ("sold in"); ORDER 1 to 1-or-more ORDER_LINE ("contains").

## SQLite Tables (SQLAlchemy Core, `backend/app/db.py`)

### `products`
| Column | Type | Rules |
|---|---|---|
| `id` | TEXT, primary key | Seed ids kept (`d01`-`d10`); new ids `d11`, `d12`, ... |
| `name` | TEXT, not null | Required, 1-120 characters |
| `category` | TEXT, not null | `laptop`, `dien-thoai`, `may-tinh-bang`, `phu-kien` |
| `grade` | TEXT, not null | `A`, `B`, `C`, `Parts` |
| `battery` | INTEGER, null | 0-100 for laptop, phone, tablet; null for accessory |
| `price` | INTEGER, not null | VND, 1 or more |
| `stock` | INTEGER, not null | 0 or more |
| `description` | TEXT, not null, default empty | Up to 1000 characters |
| `image` | TEXT, null | Null or `images/<file>` from `seed/images/` |

### `orders`
| Column | Type | Rules |
|---|---|---|
| `id` | INTEGER, primary key | SQLite rowid; restarts at 1 after a reset |
| `code` | TEXT, unique | `TO-` + `id` padded to 6 digits, set in the same transaction as the insert |
| `customer_name`, `phone`, `email`, `address` | TEXT, not null | Trimmed, required |
| `subtotal`, `shipping_fee`, `total` | INTEGER, not null | VND, computed by the backend |
| `status` | TEXT, not null | `New` on creation |
| `created_at` | TEXT, not null | ISO 8601 UTC, for example `2026-12-05T03:45:00Z` |

### `order_lines`
| Column | Type | Rules |
|---|---|---|
| `id` | INTEGER, primary key | |
| `order_id` | INTEGER, not null, foreign key `orders.id` | |
| `product_id` | TEXT, not null, foreign key `products.id` | |
| `product_name` | TEXT, not null | Name at purchase time |
| `quantity` | INTEGER, not null | 1 or more |
| `unit_price` | INTEGER, not null | Price at purchase time |

Foreign keys are declared in the schema. SQLite does not enforce them without a `PRAGMA` statement, which would be raw SQL, so the API only writes ids it has checked first (revision 2026-12-05T03:49:36Z).

## Enumerations

| Category slug (stored) | Label (shown) | Battery |
|---|---|---|
| `laptop` | Laptop | Required |
| `dien-thoai` | Phone | Required |
| `may-tinh-bang` | Tablet | Required |
| `phu-kien` | Accessory | None |

| Grade | Meaning | Badge |
|---|---|---|
| `A` | Like new | Sea Green `#06D6A0`, Midnight text |
| `B` | Light wear | Marigold `#FFC145`, Midnight text |
| `C` | Visible wear | Coral `#F78C6B`, Midnight text |
| `Parts` | For parts | Cerulean `#118AB2`, white text |

| Order status | Badge |
|---|---|
| `New` (initial) | Cerulean, white text |
| `Shipping` | Marigold, Midnight text |
| `Completed` | Sea Green, Midnight text |
| `Cancelled` | Raspberry `#EF476F`, white text |

## Seed Mapping

Each object in `seed-products.json` `products` maps one to one to a `products` row. Ids, names, categories, grades, batteries, prices, stocks, descriptions and images are copied unchanged. The seed's `categories` and `grades` arrays (Vietnamese names) are not stored; the interface uses the English labels above (Q1). A new database has no orders.
