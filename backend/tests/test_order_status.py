"""Extras E2.1 and E2.2: status changes follow the policy; cancelling restores stock exactly once, in one transaction."""

from concurrent.futures import ThreadPoolExecutor

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import delete, update

from app.db import products
from app.main import create_app
from app.routes import orders as orders_routes

CUSTOMER = {"name": "Nguyễn Văn An", "phone": "0901234567", "email": "an@example.com", "address": "12 Lê Lợi, Quận 1"}


def place(client, items, phone="0901234567"):
    response = client.post("/api/orders", json={"customer": {**CUSTOMER, "phone": phone}, "items": items})
    assert response.status_code == 201
    return response.json()


def change(client, code, status):
    return client.patch(f"/api/orders/{code}/status", json={"status": status})


def stock(client, product_id):
    return client.get(f"/api/products/{product_id}").json()["stock"]


def test_a_new_order_can_go_to_shipping_then_completed(client):
    order = place(client, [{"product_id": "d09", "quantity": 1}])
    assert order["next_statuses"] == ["Shipping", "Cancelled"]

    shipping = change(client, order["code"], "Shipping")
    assert shipping.status_code == 200
    assert shipping.json()["next_statuses"] == ["Completed", "Cancelled"]
    completed = change(client, order["code"], "Completed")

    assert completed.json()["status"] == "Completed"
    assert completed.json()["next_statuses"] == []
    assert client.get(f"/api/orders/{order['code']}").json()["status"] == "Completed"


def test_the_status_survives_a_restart(db_path):
    with TestClient(create_app(db_path)) as client:
        order = place(client, [{"product_id": "d09", "quantity": 1}])
        change(client, order["code"], "Shipping")
    with TestClient(create_app(db_path)) as client:
        assert client.get(f"/api/orders/{order['code']}").json()["status"] == "Shipping"


@pytest.mark.parametrize(
    ("path", "target", "message"),
    [
        ([], "Completed", "A New order cannot be changed to Completed."),
        ([], "New", "This order is already New."),
        (["Shipping"], "New", "A Shipping order cannot be changed to New."),
        (["Shipping", "Completed"], "Cancelled", "A Completed order is final and cannot be changed."),
        (["Shipping", "Completed"], "Shipping", "A Completed order is final and cannot be changed."),
        (["Cancelled"], "New", "A Cancelled order is final and cannot be changed."),
        (["Cancelled"], "Shipping", "A Cancelled order is final and cannot be changed."),
    ],
)
def test_moves_outside_the_policy_are_refused_and_change_nothing(client, path, target, message):
    order = place(client, [{"product_id": "d05", "quantity": 2}])
    for step in path:
        assert change(client, order["code"], step).status_code == 200
    before_status = client.get(f"/api/orders/{order['code']}").json()["status"]
    before_stock = stock(client, "d05")

    response = change(client, order["code"], target)

    assert response.status_code == 409
    assert response.json()["detail"]["message"] == message
    assert client.get(f"/api/orders/{order['code']}").json()["status"] == before_status
    assert stock(client, "d05") == before_stock


def test_an_unknown_status_or_order_is_refused(client):
    order = place(client, [{"product_id": "d09", "quantity": 1}])

    bad = change(client, order["code"], "Lost")
    assert bad.status_code == 422
    assert bad.json()["detail"]["fields"] == {"status": "Choose a valid status"}
    assert change(client, "TO-999999", "Cancelled").status_code == 404


def test_cancelling_a_new_order_puts_its_items_back_in_stock(client):
    order = place(client, [{"product_id": "d05", "quantity": 2}])
    assert stock(client, "d05") == 6

    response = change(client, order["code"], "Cancelled")

    assert response.status_code == 200
    assert response.json()["status"] == "Cancelled"
    assert response.json()["next_statuses"] == []
    assert stock(client, "d05") == 8


def test_cancelling_a_shipping_order_restores_every_line_by_its_quantity(client):
    order = place(client, [{"product_id": "d09", "quantity": 3}, {"product_id": "d05", "quantity": 2}, {"product_id": "d06", "quantity": 2}])
    assert (stock(client, "d09"), stock(client, "d05"), stock(client, "d06")) == (27, 6, 0)
    change(client, order["code"], "Shipping")

    change(client, order["code"], "Cancelled")

    assert (stock(client, "d09"), stock(client, "d05"), stock(client, "d06")) == (30, 8, 2)


def test_a_repeated_cancellation_never_restores_twice(client):
    order = place(client, [{"product_id": "d05", "quantity": 2}])
    assert change(client, order["code"], "Cancelled").status_code == 200

    again = change(client, order["code"], "Cancelled")

    assert again.status_code == 409
    assert again.json()["detail"]["message"] == "This order is already Cancelled."
    assert stock(client, "d05") == 8


def test_a_cancellation_based_on_a_stale_status_restores_nothing(client, monkeypatch):
    # The second request still "sees" the order as New after the first one cancelled it.
    order = place(client, [{"product_id": "d05", "quantity": 2}])
    assert change(client, order["code"], "Cancelled").status_code == 200
    real_read = orders_routes.read_order_row
    monkeypatch.setattr(orders_routes, "read_order_row", lambda conn, code: {**real_read(conn, code), "status": "New"})

    stale = change(client, order["code"], "Cancelled")

    assert stale.status_code == 409
    assert stale.json()["detail"]["message"] == "This order was changed at the same time. Reload the orders and try again."
    assert stock(client, "d05") == 8


def test_concurrent_cancellations_restore_stock_once(app):
    with TestClient(app) as setup:
        order = place(setup, [{"product_id": "d05", "quantity": 3}])
    clients = [TestClient(app) for _ in range(6)]

    with ThreadPoolExecutor(max_workers=6) as pool:
        results = list(pool.map(lambda c: change(c, order["code"], "Cancelled").status_code, clients))

    assert sorted(results) == [200, 409, 409, 409, 409, 409]
    with TestClient(app) as check:
        assert stock(check, "d05") == 8
        assert check.get(f"/api/orders/{order['code']}").json()["status"] == "Cancelled"


def test_a_failed_restoration_rolls_back_the_whole_cancellation(client, app):
    order = place(client, [{"product_id": "d09", "quantity": 1}, {"product_id": "d05", "quantity": 2}])
    with app.state.engine.begin() as conn:
        conn.execute(delete(products).where(products.c.id == "d05"))

    response = change(client, order["code"], "Cancelled")

    assert response.status_code == 409
    assert "could not be restored" in response.json()["detail"]["message"]
    assert client.get(f"/api/orders/{order['code']}").json()["status"] == "New"
    assert stock(client, "d09") == 29


def test_cancelling_keeps_the_historical_prices_and_totals(client, app):
    order = place(client, [{"product_id": "d09", "quantity": 2}])
    with app.state.engine.begin() as conn:
        conn.execute(update(products).where(products.c.id == "d09").values(price=250_000))

    cancelled = change(client, order["code"], "Cancelled").json()

    assert cancelled["lines"] == order["lines"]
    assert (cancelled["subtotal"], cancelled["shipping_fee"], cancelled["total"]) == (380_000, 30_000, 410_000)
