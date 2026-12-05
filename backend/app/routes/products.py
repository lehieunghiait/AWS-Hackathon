"""Products (read, add, edit), product photos and photo credits."""

from fastapi import APIRouter, Request
from sqlalchemy import Connection, insert, select, update

from ..db import IMAGES_DIR, products
from ..errors import api_error
from ..models import ProductInput
from ..rules import next_product_id, validate_product

router = APIRouter(prefix="/api")

IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}


def available_images() -> list[str]:
    """Photo choices for products: every image in seed/images/, as seed-style paths (images/<file>)."""
    return sorted(
        f"images/{path.name}"
        for path in IMAGES_DIR.iterdir()
        if path.is_file() and path.suffix.lower() in IMAGE_SUFFIXES
    )


def read_product(conn: Connection, product_id: str) -> dict | None:
    row = conn.execute(select(products).where(products.c.id == product_id)).mappings().first()
    return dict(row) if row else None


def checked_values(body: ProductInput) -> dict:
    values, errors = validate_product(body.model_dump(), available_images())
    if errors:
        raise api_error(422, "Check the highlighted fields.", errors)
    return values


@router.get("/products")
def list_products(request: Request) -> list[dict]:
    with request.app.state.engine.connect() as conn:
        rows = conn.execute(select(products).order_by(products.c.id)).mappings().all()
    return [dict(row) for row in rows]


@router.get("/products/{product_id}")
def get_product(product_id: str, request: Request) -> dict:
    with request.app.state.engine.connect() as conn:
        product = read_product(conn, product_id)
    if product is None:
        raise api_error(404, "This device was not found.")
    return product


@router.post("/products", status_code=201)
def create_product(body: ProductInput, request: Request) -> dict:
    values = checked_values(body)
    with request.app.state.engine.begin() as conn:
        product_id = next_product_id(conn.execute(select(products.c.id)).scalars())
        conn.execute(insert(products).values(id=product_id, **values))
        return read_product(conn, product_id)


@router.put("/products/{product_id}")
def update_product(product_id: str, body: ProductInput, request: Request) -> dict:
    values = checked_values(body)
    with request.app.state.engine.begin() as conn:
        if conn.execute(update(products).where(products.c.id == product_id).values(**values)).rowcount != 1:
            raise api_error(404, "This device was not found.")
        return read_product(conn, product_id)


@router.get("/images")
def list_images() -> list[str]:
    return available_images()


@router.get("/credits")
def photo_credits() -> dict:
    return {"markdown": (IMAGES_DIR / "CREDITS.md").read_text(encoding="utf-8")}
