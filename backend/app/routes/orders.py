"""Cart quote, order creation (one transaction with the stock update) and order reads."""

from dataclasses import asdict

from fastapi import APIRouter, Request
from sqlalchemy import Connection, insert, select, update

from ..db import order_lines, orders, products
from ..errors import api_error
from ..models import OrderRequest, QuoteRequest
from ..rules import NEW_STATUS, clean_customer, merge_items, order_code, price_lines, problem_message, utc_now

router = APIRouter(prefix="/api")


def load_products(conn: Connection, product_ids: list[str]) -> dict[str, dict]:
    rows = conn.execute(select(products).where(products.c.id.in_(product_ids))).mappings().all()
    return {row["id"]: dict(row) for row in rows}


def order_json(order: dict, lines: list[dict]) -> dict:
    return {
        "code": order["code"],
        "customer_name": order["customer_name"],
        "phone": order["phone"],
        "email": order["email"],
        "address": order["address"],
        "lines": [
            {
                "product_id": line["product_id"],
                "product_name": line["product_name"],
                "quantity": line["quantity"],
                "unit_price": line["unit_price"],
                "line_total": line["unit_price"] * line["quantity"],
            }
            for line in lines
        ],
        "subtotal": order["subtotal"],
        "shipping_fee": order["shipping_fee"],
        "total": order["total"],
        "status": order["status"],
        "created_at": order["created_at"],
    }


def read_orders(conn: Connection, code: str | None = None) -> list[dict]:
    """Orders newest first, each with its lines."""
    query = select(orders).order_by(orders.c.id.desc())
    if code is not None:
        query = query.where(orders.c.code == code)
    order_rows = [dict(row) for row in conn.execute(query).mappings().all()]
    if not order_rows:
        return []
    line_rows = conn.execute(
        select(order_lines)
        .where(order_lines.c.order_id.in_([row["id"] for row in order_rows]))
        .order_by(order_lines.c.id)
    ).mappings()
    lines_by_order: dict[int, list[dict]] = {}
    for line in line_rows:
        lines_by_order.setdefault(line["order_id"], []).append(dict(line))
    return [order_json(row, lines_by_order.get(row["id"], [])) for row in order_rows]


@router.post("/cart/quote")
def quote_cart(body: QuoteRequest, request: Request) -> dict:
    quantities = merge_items((item.product_id, item.quantity) for item in body.items)
    with request.app.state.engine.connect() as conn:
        found = load_products(conn, list(quantities))
    return asdict(price_lines(found, quantities))


@router.post("/orders", status_code=201)
def create_order(body: OrderRequest, request: Request) -> dict:
    customer, errors = clean_customer(body.customer.model_dump())
    if errors:
        raise api_error(422, "Fill in the highlighted fields.", errors)
    quantities = merge_items((item.product_id, item.quantity) for item in body.items)

    # One transaction: any exception below rolls back the order, its lines and every stock change.
    with request.app.state.engine.begin() as conn:
        quote = price_lines(load_products(conn, list(quantities)), quantities)
        problems = [line for line in quote.lines if line.problem]
        if problems:
            raise api_error(409, " ".join(problem_message(line) for line in problems))

        order_id = conn.execute(
            insert(orders).values(
                customer_name=customer["name"],
                phone=customer["phone"],
                email=customer["email"],
                address=customer["address"],
                subtotal=quote.subtotal,
                shipping_fee=quote.shipping_fee,
                total=quote.total,
                status=NEW_STATUS,
                created_at=utc_now(),
            )
        ).inserted_primary_key[0]
        code = order_code(order_id)
        conn.execute(update(orders).where(orders.c.id == order_id).values(code=code))
        conn.execute(
            insert(order_lines),
            [
                {
                    "order_id": order_id,
                    "product_id": line.product_id,
                    "product_name": line.name,
                    "quantity": line.quantity,
                    "unit_price": line.unit_price,
                }
                for line in quote.lines
            ],
        )
        for line in quote.lines:
            # Guarded update: never lets stock go below zero, even if another order got there first.
            lowered = conn.execute(
                update(products)
                .where(products.c.id == line.product_id, products.c.stock >= line.quantity)
                .values(stock=products.c.stock - line.quantity)
            )
            if lowered.rowcount != 1:
                raise api_error(409, f"{line.name} sold out while you were checking out.")

        return read_orders(conn, code)[0]


@router.get("/orders")
def list_orders(request: Request) -> list[dict]:
    with request.app.state.engine.connect() as conn:
        return read_orders(conn)


@router.get("/orders/{code}")
def get_order(code: str, request: Request) -> dict:
    with request.app.state.engine.connect() as conn:
        found = read_orders(conn, code)
    if not found:
        raise api_error(404, "This order was not found.")
    return found[0]
