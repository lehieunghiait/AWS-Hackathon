"""Order API: stock is checked by the backend and an order and its stock changes are saved together or not at all."""

from sqlalchemy import update

from app.db import products
from app.routes import orders as orders_routes

CUSTOMER = {"name": "Nguyễn Văn An", "phone": "0901234567", "email": "an@example.com", "address": "12 Lê Lợi, Quận 1, TP.HCM"}


def place(client, items, customer=CUSTOMER):
    return client.post("/api/orders", json={"customer": customer, "items": items})


def stock(client, product_id):
    return client.get(f"/api/products/{product_id}").json()["stock"]


def order_count(client):
    return len(client.get("/api/orders").json())


def test_an_order_lowers_the_stock_and_gets_a_code(client):
    response = place(client, [{"product_id": "d04", "quantity": 2}])

    assert response.status_code == 201
    order = response.json()
    assert order["code"] == "TO-000001"
    assert order["status"] == "New"
    assert order["customer_name"] == "Nguyễn Văn An"
    assert order["lines"] == [
        {"product_id": "d04", "product_name": "iPhone 13 Pro", "quantity": 2, "unit_price": 13_500_000, "line_total": 27_000_000}
    ]
    assert (order["subtotal"], order["shipping_fee"], order["total"]) == (27_000_000, 0, 27_000_000)
    assert order["created_at"].endswith("Z")
    assert stock(client, "d04") == 1


def test_buying_the_whole_stock_leaves_zero(client):
    assert place(client, [{"product_id": "d06", "quantity": 2}]).status_code == 201
    assert stock(client, "d06") == 0
    assert place(client, [{"product_id": "d06", "quantity": 1}]).status_code == 409


def test_shipping_is_added_below_500000(client):
    order = place(client, [{"product_id": "d09", "quantity": 1}]).json()

    assert (order["subtotal"], order["shipping_fee"], order["total"]) == (190_000, 30_000, 220_000)


def test_shipping_is_free_above_500000(client):
    order = place(client, [{"product_id": "d09", "quantity": 3}]).json()

    assert (order["subtotal"], order["shipping_fee"], order["total"]) == (570_000, 0, 570_000)


def test_more_than_the_stock_is_refused_and_nothing_changes(client):
    response = place(client, [{"product_id": "d04", "quantity": 4}])

    assert response.status_code == 409
    assert response.json()["detail"]["message"] == "Only 3 left of iPhone 13 Pro."
    assert stock(client, "d04") == 3
    assert order_count(client) == 0


def test_a_sold_out_device_is_refused(client):
    response = place(client, [{"product_id": "d03", "quantity": 1}])

    assert response.status_code == 409
    assert response.json()["detail"]["message"] == "Dell XPS 13 is sold out."
    assert order_count(client) == 0


def test_one_bad_line_refuses_the_whole_order(client):
    response = place(client, [{"product_id": "d09", "quantity": 1}, {"product_id": "d04", "quantity": 4}])

    assert response.status_code == 409
    assert stock(client, "d09") == 30
    assert stock(client, "d04") == 3
    assert order_count(client) == 0


def test_duplicate_lines_are_added_up_before_the_stock_check(client):
    response = place(client, [{"product_id": "d04", "quantity": 2}, {"product_id": "d04", "quantity": 2}])

    assert response.status_code == 409
    assert stock(client, "d04") == 3


def test_an_unknown_product_is_refused(client):
    response = place(client, [{"product_id": "d99", "quantity": 1}])

    assert response.status_code == 409
    assert response.json()["detail"]["message"] == "A product in your cart is no longer available."
    assert order_count(client) == 0


def test_empty_customer_fields_are_refused_with_a_message_per_field(client):
    response = place(client, [{"product_id": "d09", "quantity": 1}], {**CUSTOMER, "name": "", "address": "   "})

    assert response.status_code == 422
    assert response.json()["detail"]["fields"] == {"name": "Enter your name", "address": "Enter your address"}
    assert stock(client, "d09") == 30
    assert order_count(client) == 0


def test_a_missing_customer_field_is_refused(client):
    customer = {key: value for key, value in CUSTOMER.items() if key != "phone"}

    response = place(client, [{"product_id": "d09", "quantity": 1}], customer)

    assert response.status_code == 422
    assert response.json()["detail"]["fields"] == {"phone": "Enter your phone number"}


def test_an_invalid_phone_or_email_is_refused_and_nothing_changes(client):
    bad_phone = place(client, [{"product_id": "d09", "quantity": 1}], {**CUSTOMER, "phone": "9012345678"})
    bad_both = place(client, [{"product_id": "d09", "quantity": 1}], {**CUSTOMER, "phone": "09012abc67", "email": "buyer@"})

    assert bad_phone.status_code == 422
    assert bad_phone.json()["detail"]["fields"] == {"phone": "Enter a 10-digit phone number starting with 0"}
    assert bad_both.status_code == 422
    assert bad_both.json()["detail"]["fields"] == {
        "phone": "Enter a 10-digit phone number starting with 0",
        "email": "Enter an email like name@domain.com",
    }
    assert stock(client, "d09") == 30
    assert order_count(client) == 0


def test_a_valid_phone_and_email_place_the_order(client):
    response = place(client, [{"product_id": "d09", "quantity": 1}], {**CUSTOMER, "phone": " 0901234567 ", "email": "buyer@example.com"})

    assert response.status_code == 201
    assert (response.json()["phone"], response.json()["email"]) == ("0901234567", "buyer@example.com")
    assert stock(client, "d09") == 29


def test_zero_quantity_and_an_empty_cart_are_refused(client):
    assert place(client, [{"product_id": "d09", "quantity": 0}]).status_code == 422
    assert place(client, []).status_code == 422
    assert order_count(client) == 0


def test_a_stock_change_during_checkout_rolls_back_the_whole_order(client, app, monkeypatch):
    # The check passes on stale stock, then the guarded update finds less stock in the database.
    real_load = orders_routes.load_products

    def stale_load(conn, product_ids):
        found = real_load(conn, product_ids)
        with app.state.engine.begin() as other:
            other.execute(update(products).where(products.c.id == "d04").values(stock=1))
        return found

    monkeypatch.setattr(orders_routes, "load_products", stale_load)

    response = place(client, [{"product_id": "d09", "quantity": 2}, {"product_id": "d04", "quantity": 2}])

    assert response.status_code == 409
    monkeypatch.undo()
    assert order_count(client) == 0
    assert stock(client, "d09") == 30
    assert stock(client, "d04") == 1


def test_orders_are_listed_newest_first_and_read_by_code(client):
    place(client, [{"product_id": "d09", "quantity": 1}])
    place(client, [{"product_id": "d05", "quantity": 1}])

    assert [order["code"] for order in client.get("/api/orders").json()] == ["TO-000002", "TO-000001"]
    assert client.get("/api/orders/TO-000001").json()["lines"][0]["product_name"] == "Sạc USB-C 20 W"
    assert client.get("/api/orders/TO-999999").status_code == 404


def test_an_order_keeps_its_unit_price_after_a_price_change(client, app):
    place(client, [{"product_id": "d09", "quantity": 1}])
    with app.state.engine.begin() as conn:
        conn.execute(update(products).where(products.c.id == "d09").values(price=250_000))

    order = client.get("/api/orders/TO-000001").json()

    assert order["lines"][0]["unit_price"] == 190_000
    assert order["total"] == 220_000


def test_the_quote_uses_database_prices_and_reports_stock_problems(client):
    quote = client.post(
        "/api/cart/quote", json={"items": [{"product_id": "d09", "quantity": 2}, {"product_id": "d04", "quantity": 5}]}
    ).json()

    assert [(line["product_id"], line["unit_price"], line["stock"], line["problem"]) for line in quote["lines"]] == [
        ("d09", 190_000, 30, None),
        ("d04", 13_500_000, 3, "not_enough_stock"),
    ]
    assert quote["can_order"] is False
    assert quote["free_shipping_from"] == 500_000
