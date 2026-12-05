"""SQLite storage through SQLAlchemy Core: tables, engine, seeding and reset."""

import json
import os
from pathlib import Path

from sqlalchemy import (
    Column,
    Engine,
    ForeignKey,
    Integer,
    MetaData,
    String,
    Table,
    Text,
    create_engine,
    insert,
    inspect,
)

ROOT_DIR = Path(__file__).resolve().parents[2]
SEED_FILE = ROOT_DIR / "seed" / "seed-products.json"
IMAGES_DIR = ROOT_DIR / "seed" / "images"
DEFAULT_DB_PATH = ROOT_DIR / "backend" / "data" / "shop.db"

PRODUCT_FIELDS = ("id", "name", "category", "grade", "battery", "price", "stock", "description", "image")

metadata = MetaData()

products = Table(
    "products",
    metadata,
    Column("id", String, primary_key=True),
    Column("name", String, nullable=False),
    Column("category", String, nullable=False),
    Column("grade", String, nullable=False),
    Column("battery", Integer, nullable=True),
    Column("price", Integer, nullable=False),
    Column("stock", Integer, nullable=False),
    Column("description", Text, nullable=False, default=""),
    Column("image", String, nullable=True),
)

orders = Table(
    "orders",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("code", String, unique=True, nullable=True),
    Column("customer_name", String, nullable=False),
    Column("phone", String, nullable=False),
    Column("email", String, nullable=False),
    Column("address", Text, nullable=False),
    Column("subtotal", Integer, nullable=False),
    Column("shipping_fee", Integer, nullable=False),
    Column("total", Integer, nullable=False),
    Column("status", String, nullable=False),
    Column("created_at", String, nullable=False),
)

order_lines = Table(
    "order_lines",
    metadata,
    Column("id", Integer, primary_key=True),
    Column("order_id", Integer, ForeignKey("orders.id"), nullable=False),
    Column("product_id", String, ForeignKey("products.id"), nullable=False),
    Column("product_name", String, nullable=False),
    Column("quantity", Integer, nullable=False),
    Column("unit_price", Integer, nullable=False),
)


def db_path_from_env() -> Path:
    """The app database file: TO_DB_PATH if set (relative to the repo root), else backend/data/shop.db."""
    value = os.environ.get("TO_DB_PATH")
    if not value:
        return DEFAULT_DB_PATH
    path = Path(value)
    return path if path.is_absolute() else ROOT_DIR / path


def make_engine(db_path: Path | str | None = None) -> Engine:
    path = Path(db_path) if db_path else db_path_from_env()
    path.parent.mkdir(parents=True, exist_ok=True)
    return create_engine(f"sqlite:///{path}")


def load_seed_products() -> list[dict]:
    """The 10 sample products from seed/seed-products.json, unchanged."""
    data = json.loads(SEED_FILE.read_text(encoding="utf-8"))
    return [{field: product[field] for field in PRODUCT_FIELDS} for product in data["products"]]


def init_db(engine: Engine) -> bool:
    """Create the tables; load the seed only when the database is new. Returns True when it seeded."""
    with engine.begin() as conn:
        is_new = not inspect(conn).has_table(products.name)
        metadata.create_all(conn)
        if is_new:
            conn.execute(insert(products), load_seed_products())
    return is_new


def reset_db(engine: Engine) -> int:
    """Back to the sample data: drop and recreate every table, load the seed, no orders."""
    seed_products = load_seed_products()
    with engine.begin() as conn:
        metadata.drop_all(conn)
        metadata.create_all(conn)
        conn.execute(insert(products), seed_products)
    return len(seed_products)
