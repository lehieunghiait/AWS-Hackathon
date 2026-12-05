"""Extra E3.1: the admin overview (revenue, order count, devices running low), read from stored data."""

from fastapi import APIRouter, Request
from sqlalchemy import func, select

from ..db import orders, products
from ..rules import CANCELLED_STATUS, LOW_STOCK_AT_MOST

router = APIRouter(prefix="/api/admin")


@router.get("/overview")
def overview(request: Request) -> dict:
    """Revenue is the sum of the totals stored on the orders (shipping included) for every order that is
    not Cancelled; current product prices are never used. The order count covers every status."""
    with request.app.state.engine.connect() as conn:
        revenue = conn.execute(
            select(func.coalesce(func.sum(orders.c.total), 0)).where(orders.c.status != CANCELLED_STATUS)
        ).scalar_one()
        order_count = conn.execute(select(func.count()).select_from(orders)).scalar_one()
        low_stock = conn.execute(
            select(products.c.id, products.c.name, products.c.stock)
            .where(products.c.stock <= LOW_STOCK_AT_MOST)
            .order_by(products.c.stock, products.c.id)
        ).mappings().all()
    return {
        "revenue": revenue,
        "order_count": order_count,
        "low_stock_at_most": LOW_STOCK_AT_MOST,
        "low_stock": [dict(row) for row in low_stock],
    }
