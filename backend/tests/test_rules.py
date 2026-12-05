"""Shipping and stock rules (pure functions in app/rules.py)."""

import pytest

from app.rules import clean_customer, merge_items, order_code, price_lines, problem_message, shipping_fee, stock_problem

IPHONE = {"id": "d04", "name": "iPhone 13 Pro", "image": "images/iphone-13-pro.jpg", "price": 13_500_000, "stock": 3}
DELL = {"id": "d03", "name": "Dell XPS 13", "image": "images/dell-xps-13.jpg", "price": 7_500_000, "stock": 0}
CHARGER = {"id": "d09", "name": "Sạc USB-C 20 W", "image": "images/usb-c-charger-20w.jpg", "price": 190_000, "stock": 30}
CATALOG = {product["id"]: product for product in (IPHONE, DELL, CHARGER)}


@pytest.mark.parametrize(
    ("subtotal", "fee"),
    [(1, 30_000), (190_000, 30_000), (499_999, 30_000), (500_000, 0), (500_001, 0), (600_000, 0), (14_900_000, 0)],
)
def test_shipping_is_free_from_500000_otherwise_30000(subtotal, fee):
    assert shipping_fee(subtotal) == fee


def test_total_is_subtotal_plus_shipping_under_the_threshold():
    quote = price_lines(CATALOG, {"d09": 2})

    assert (quote.subtotal, quote.shipping_fee, quote.total) == (380_000, 30_000, 410_000)
    assert quote.can_order is True


def test_total_has_no_shipping_from_the_threshold():
    quote = price_lines(CATALOG, {"d09": 3})

    assert (quote.subtotal, quote.shipping_fee, quote.total) == (570_000, 0, 570_000)


def test_prices_come_from_the_products_not_the_cart():
    quote = price_lines(CATALOG, {"d04": 1, "d09": 1})

    assert [(line.product_id, line.unit_price, line.line_total) for line in quote.lines] == [
        ("d04", 13_500_000, 13_500_000),
        ("d09", 190_000, 190_000),
    ]
    assert quote.total == 13_690_000


@pytest.mark.parametrize(
    ("stock", "quantity", "problem"),
    [(0, 1, "sold_out"), (3, 4, "not_enough_stock"), (3, 3, None), (3, 2, None), (1, 1, None)],
)
def test_sold_out_or_above_stock_cannot_be_bought(stock, quantity, problem):
    assert stock_problem(stock, quantity) == problem


def test_a_quote_with_any_problem_cannot_be_ordered():
    quote = price_lines(CATALOG, {"d09": 1, "d04": 4, "d03": 1, "d99": 1})

    assert [line.problem for line in quote.lines] == [None, "not_enough_stock", "sold_out", "not_found"]
    assert quote.can_order is False
    assert [problem_message(line) for line in quote.lines[1:]] == [
        "Only 3 left of iPhone 13 Pro.",
        "Dell XPS 13 is sold out.",
        "A product in your cart is no longer available.",
    ]


def test_an_empty_cart_cannot_be_ordered():
    quote = price_lines(CATALOG, {})

    assert (quote.subtotal, quote.shipping_fee, quote.total, quote.can_order) == (0, 0, 0, False)


def test_lines_for_the_same_product_are_added_together():
    assert merge_items([("d04", 2), ("d09", 1), ("d04", 2)]) == {"d04": 4, "d09": 1}
    assert price_lines(CATALOG, merge_items([("d04", 2), ("d04", 2)])).lines[0].problem == "not_enough_stock"


def test_all_four_customer_fields_are_required_and_trimmed():
    values, errors = clean_customer({"name": "  Lan  ", "phone": "", "email": "   ", "address": None})

    assert values["name"] == "Lan"
    assert errors == {
        "phone": "Enter your phone number",
        "email": "Enter your email",
        "address": "Enter your address",
    }


def test_complete_customer_details_pass():
    _, errors = clean_customer(
        {"name": "Lan", "phone": "0901234567", "email": "lan@example.com", "address": "1 Le Loi, District 1"}
    )

    assert errors == {}


VALID_CUSTOMER = {"name": "Lan", "phone": "0901234567", "email": "buyer@example.com", "address": "1 Le Loi, District 1"}
PHONE_MESSAGE = "Enter a 10-digit phone number starting with 0"
EMAIL_MESSAGE = "Enter an email like name@domain.com"


@pytest.mark.parametrize("phone", ["0901234567", "0123456789", "  0987654321  "])
def test_a_phone_of_10_digits_starting_with_0_is_accepted(phone):
    assert clean_customer({**VALID_CUSTOMER, "phone": phone})[1] == {}


@pytest.mark.parametrize(
    "phone",
    ["9012345678", "090123456", "09012345678", "09012abc67", "+84901234567", "090 123 4567", "090-123-4567", "0９01234567"],
)
def test_other_phones_are_refused(phone):
    assert clean_customer({**VALID_CUSTOMER, "phone": phone})[1] == {"phone": PHONE_MESSAGE}


@pytest.mark.parametrize("email", ["buyer@example.com", "first.last+shop@mail.example.vn", "a@b.co"])
def test_an_email_like_name_at_domain_is_accepted(email):
    assert clean_customer({**VALID_CUSTOMER, "email": email})[1] == {}


@pytest.mark.parametrize(
    "email",
    ["buyer", "buyer@", "@example.com", "buyer@example", "buyer@.com", "buyer@example.", "buy er@example.com", "a@b@example.com"],
)
def test_malformed_emails_are_refused(email):
    assert clean_customer({**VALID_CUSTOMER, "email": email})[1] == {"email": EMAIL_MESSAGE}


def test_empty_phone_and_email_keep_the_required_message():
    assert clean_customer({**VALID_CUSTOMER, "phone": " ", "email": ""})[1] == {
        "phone": "Enter your phone number",
        "email": "Enter your email",
    }


def test_order_codes_are_TO_and_six_digits():
    assert order_code(1) == "TO-000001"
    assert order_code(42) == "TO-000042"
