"""Products, product photos and photo credits."""

from fastapi import APIRouter, Request
from sqlalchemy import select

from ..db import IMAGES_DIR, products
from ..errors import api_error

router = APIRouter(prefix="/api")

IMAGE_SUFFIXES = {".jpg", ".jpeg", ".png", ".webp"}


def available_images() -> list[str]:
    """Photo choices for products: every image in seed/images/, as seed-style paths (images/<file>)."""
    return sorted(
        f"images/{path.name}"
        for path in IMAGES_DIR.iterdir()
        if path.is_file() and path.suffix.lower() in IMAGE_SUFFIXES
    )


@router.get("/products")
def list_products(request: Request) -> list[dict]:
    with request.app.state.engine.connect() as conn:
        rows = conn.execute(select(products).order_by(products.c.id)).mappings().all()
    return [dict(row) for row in rows]


@router.get("/products/{product_id}")
def get_product(product_id: str, request: Request) -> dict:
    with request.app.state.engine.connect() as conn:
        row = conn.execute(select(products).where(products.c.id == product_id)).mappings().first()
    if row is None:
        raise api_error(404, "This device was not found.")
    return dict(row)


@router.get("/images")
def list_images() -> list[str]:
    return available_images()


@router.get("/credits")
def photo_credits() -> dict:
    return {"markdown": (IMAGES_DIR / "CREDITS.md").read_text(encoding="utf-8")}
