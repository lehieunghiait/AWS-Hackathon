"""Business rules in one place: shipping, cart pricing with stock checks, customer details, order codes."""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from datetime import datetime, timezone

FREE_SHIPPING_FROM = 500_000
SHIPPING_FEE = 30_000
NEW_STATUS = "New"
ORDER_STATUSES = ("New", "Shipping", "Completed", "Cancelled")

# Checkout fields: (message when empty, maximum length).
CUSTOMER_FIELDS = {
    "name": ("Enter your name", 200),
    "phone": ("Enter your phone number", 200),
    "email": ("Enter your email", 200),
    "address": ("Enter your address", 500),
}


def shipping_fee(subtotal: int) -> int:
    """Free shipping from a 500.000 ₫ subtotal, otherwise 30.000 ₫."""
    return 0 if subtotal >= FREE_SHIPPING_FROM else SHIPPING_FEE


@dataclass
class PricedLine:
    product_id: str
    name: str
    image: str | None
    unit_price: int
    quantity: int
    stock: int
    line_total: int
    problem: str | None  # None, "sold_out", "not_enough_stock" or "not_found"


@dataclass
class Quote:
    lines: list[PricedLine] = field(default_factory=list)
    subtotal: int = 0
    shipping_fee: int = 0
    total: int = 0
    can_order: bool = False
    free_shipping_from: int = FREE_SHIPPING_FROM


def merge_items(items: Iterable[tuple[str, int]]) -> dict[str, int]:
    """Adds up the quantities of lines that name the same product, keeping the first-seen order."""
    merged: dict[str, int] = {}
    for product_id, quantity in items:
        merged[product_id] = merged.get(product_id, 0) + quantity
    return merged


def stock_problem(stock: int, quantity: int) -> str | None:
    """Sold-out devices, or more than the stock, can't be bought."""
    if stock <= 0:
        return "sold_out"
    if quantity > stock:
        return "not_enough_stock"
    return None


def price_lines(products_by_id: Mapping[str, Mapping], quantities: Mapping[str, int]) -> Quote:
    """Prices come from the database rows; total = subtotal + shipping."""
    lines: list[PricedLine] = []
    for product_id, quantity in quantities.items():
        product = products_by_id.get(product_id)
        if product is None:
            lines.append(PricedLine(product_id, "", None, 0, quantity, 0, 0, "not_found"))
            continue
        lines.append(
            PricedLine(
                product_id=product_id,
                name=product["name"],
                image=product["image"],
                unit_price=product["price"],
                quantity=quantity,
                stock=product["stock"],
                line_total=product["price"] * quantity,
                problem=stock_problem(product["stock"], quantity),
            )
        )
    if not lines:
        return Quote()
    subtotal = sum(line.line_total for line in lines)
    fee = shipping_fee(subtotal)
    return Quote(
        lines=lines,
        subtotal=subtotal,
        shipping_fee=fee,
        total=subtotal + fee,
        can_order=all(line.problem is None for line in lines),
    )


def problem_message(line: PricedLine) -> str:
    if line.problem == "not_found":
        return "A product in your cart is no longer available."
    if line.problem == "sold_out":
        return f"{line.name} is sold out."
    return f"Only {line.stock} left of {line.name}."


def clean_customer(raw: Mapping[str, str | None]) -> tuple[dict[str, str], dict[str, str]]:
    """Trims the four checkout fields; every one is required. Returns (values, errors by field)."""
    values: dict[str, str] = {}
    errors: dict[str, str] = {}
    for name, (empty_message, max_length) in CUSTOMER_FIELDS.items():
        value = (raw.get(name) or "").strip()
        if not value:
            errors[name] = empty_message
        elif len(value) > max_length:
            errors[name] = f"Keep this under {max_length} characters"
        values[name] = value
    return values, errors


def order_code(order_id: int) -> str:
    return f"TO-{order_id:06d}"


def utc_now() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
