"""Extra E2.3: customer order lookup by exact phone number, without other customers' details."""

import pytest

CUSTOMER = {"name": "Nguyễn Văn An", "phone": "0901234567", "email": "an@example.com", "address": "12 Lê Lợi, Quận 1"}


def place(client, phone, product_id="d09", quantity=1):
    response = client.post(
        "/api/orders", json={"customer": {**CUSTOMER, "phone": phone}, "items": [{"product_id": product_id, "quantity": quantity}]}
    )
    assert response.status_code == 201
    return response.json()


def lookup(client, phone):
    return client.post("/api/orders/lookup", json={"phone": phone})


def test_lookup_returns_only_the_orders_for_that_phone_newest_first(client):
    first = place(client, "0901234567", "d09", 2)
    place(client, "0912345678", "d05", 1)
    second = place(client, "0901234567", "d10", 1)

    response = lookup(client, "0901234567")

    assert response.status_code == 200
    assert [order["code"] for order in response.json()] == [second["code"], first["code"]]
    assert response.json()[1] == {"code": first["code"], "status": "New", "created_at": first["created_at"], "total": 410_000, "items": 2}


def test_lookup_shows_no_customer_details(client):
    place(client, "0901234567")

    order = lookup(client, "0901234567").json()[0]

    assert set(order) == {"code", "status", "created_at", "total", "items"}


@pytest.mark.parametrize("typed", [" 0901234567 ", "090 123 4567", "090-123-4567", "090.123.4567"])
def test_spaces_dots_and_hyphens_are_ignored(client, typed):
    place(client, "0901234567")

    assert len(lookup(client, typed).json()) == 1


def test_a_phone_with_no_orders_gives_an_empty_list(client):
    place(client, "0901234567")

    assert lookup(client, "0999999999").json() == []


def test_a_partial_number_does_not_match(client):
    place(client, "0901234567")

    assert lookup(client, "090123456").status_code == 422
    assert lookup(client, "0901234560").json() == []


@pytest.mark.parametrize("phone", ["", "   ", "abc", "+84901234567", None])
def test_an_invalid_phone_is_refused(client, phone):
    response = lookup(client, phone)

    assert response.status_code == 422
    assert response.json()["detail"]["fields"] == {"phone": "Enter a 10-digit phone number starting with 0"}


def test_lookup_shows_the_current_status_and_changes_nothing(client):
    order = place(client, "0901234567", "d05", 2)
    client.patch(f"/api/orders/{order['code']}/status", json={"status": "Shipping"})
    before = client.get("/api/orders").json()

    assert lookup(client, "0901234567").json()[0]["status"] == "Shipping"
    assert client.get("/api/orders").json() == before
    assert client.get("/api/products/d05").json()["stock"] == 6
