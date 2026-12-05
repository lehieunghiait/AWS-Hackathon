"""Business rules in one place: shipping, cart pricing with stock checks, customer details, order codes."""

from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from datetime import datetime, timezone

FREE_SHIPPING_FROM = 500_000
SHIPPING_FEE = 30_000
NEW_STATUS = "New"
ORDER_STATUSES = ("New", "Shipping", "Completed", "Cancelled")

# Category slugs as stored in the seed; accessories have no battery.
CATEGORIES = ("laptop", "dien-thoai", "may-tinh-bang", "phu-kien")
ACCESSORY = "phu-kien"
GRADES = ("A", "B", "C", "Parts")
NAME_MAX = 120
DESCRIPTION_MAX = 1000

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


def _is_whole_number(value: object) -> bool:
    return isinstance(value, int) and not isinstance(value, bool)


def validate_product(data: Mapping, image_choices: Iterable[str]) -> tuple[dict, dict[str, str]]:
    """Checks every product field the owner can set. Returns (clean values, errors by field)."""
    errors: dict[str, str] = {}

    name = data.get("name").strip() if isinstance(data.get("name"), str) else ""
    if not name:
        errors["name"] = "Enter a name"
    elif len(name) > NAME_MAX:
        errors["name"] = f"Keep the name under {NAME_MAX} characters"

    category = data.get("category")
    if category not in CATEGORIES:
        errors["category"] = "Choose a category"

    grade = data.get("grade")
    if grade not in GRADES:
        errors["grade"] = "Choose a grade"

    battery = data.get("battery")
    if category == ACCESSORY:
        if battery is not None:
            errors["battery"] = "Accessories have no battery"
    elif category in CATEGORIES and not (_is_whole_number(battery) and 0 <= battery <= 100):
        errors["battery"] = "Enter battery health from 0 to 100"

    price = data.get("price")
    if not (_is_whole_number(price) and price >= 1):
        errors["price"] = "Enter a price above 0"

    stock = data.get("stock")
    if not (_is_whole_number(stock) and stock >= 0):
        errors["stock"] = "Enter a stock of 0 or more"

    description = data.get("description") or ""
    description = description.strip() if isinstance(description, str) else ""
    if len(description) > DESCRIPTION_MAX:
        errors["description"] = f"Keep the description under {DESCRIPTION_MAX} characters"

    image = data.get("image") or None
    if image is not None and image not in set(image_choices):
        errors["image"] = "Choose a photo from the list"

    values = {
        "name": name,
        "category": category,
        "grade": grade,
        "battery": None if category == ACCESSORY else battery,
        "price": price,
        "stock": stock,
        "description": description,
        "image": image,
    }
    return values, errors


def next_product_id(existing_ids: Iterable[str]) -> str:
    """Continues the seed pattern: d01..d10, then d11, d12, ..."""
    numbers = [int(product_id[1:]) for product_id in existing_ids if product_id[:1] == "d" and product_id[1:].isdigit()]
    return f"d{max(numbers, default=0) + 1:02d}"
