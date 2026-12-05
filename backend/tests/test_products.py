"""Admin product add and edit: validation by the business rules, and the store sees the change at once."""

import pytest

from app.rules import next_product_id

LAPTOP = {
    "name": "  Lenovo ThinkPad X1 Carbon  ",
    "category": "laptop",
    "grade": "A",
    "battery": 90,
    "price": 12_500_000,
    "stock": 2,
    "description": "Core i7, 16 GB RAM, 512 GB SSD.",
    "image": "images/thinkpad-t14.jpg",
}
ACCESSORY = {**LAPTOP, "name": "Cáp USB-C", "category": "phu-kien", "battery": None, "price": 90_000, "image": None}


def fields(response):
    assert response.status_code == 422
    return response.json()["detail"]["fields"]


def test_adding_a_product_gives_the_next_id_and_shows_it_in_the_store(client):
    response = client.post("/api/products", json=LAPTOP)

    assert response.status_code == 201
    product = response.json()
    assert product == {**LAPTOP, "id": "d11", "name": "Lenovo ThinkPad X1 Carbon"}
    store = client.get("/api/products").json()
    assert len(store) == 11
    assert store[-1]["id"] == "d11"
    assert client.post("/api/products", json=ACCESSORY).json()["id"] == "d12"


def test_a_product_may_have_no_photo_or_an_empty_description(client):
    response = client.post("/api/products", json={**ACCESSORY, "description": ""})

    assert response.status_code == 201
    assert response.json()["image"] is None
    assert response.json()["battery"] is None


@pytest.mark.parametrize("battery", [None, -1, 101])
def test_laptops_phones_and_tablets_need_a_battery_from_0_to_100(client, battery):
    for category in ("laptop", "dien-thoai", "may-tinh-bang"):
        assert fields(client.post("/api/products", json={**LAPTOP, "category": category, "battery": battery})) == {
            "battery": "Enter battery health from 0 to 100"
        }


@pytest.mark.parametrize("battery", [0, 100])
def test_battery_limits_0_and_100_are_accepted(client, battery):
    assert client.post("/api/products", json={**LAPTOP, "battery": battery}).status_code == 201


def test_accessories_have_no_battery(client):
    assert fields(client.post("/api/products", json={**ACCESSORY, "battery": 80})) == {"battery": "Accessories have no battery"}


@pytest.mark.parametrize(
    ("change", "field", "message"),
    [
        ({"name": "   "}, "name", "Enter a name"),
        ({"category": "watch"}, "category", "Choose a category"),
        ({"grade": "D"}, "grade", "Choose a grade"),
        ({"grade": None}, "grade", "Choose a grade"),
        ({"price": 0}, "price", "Enter a price above 0"),
        ({"stock": -1}, "stock", "Enter a stock of 0 or more"),
        ({"stock": None}, "stock", "Enter a stock of 0 or more"),
        ({"image": "images/upload.jpg"}, "image", "Choose a photo from the list"),
        ({"description": "x" * 1001}, "description", "Keep the description under 1000 characters"),
    ],
)
def test_invalid_fields_are_refused_with_a_message(client, change, field, message):
    assert fields(client.post("/api/products", json={**LAPTOP, **change}))[field] == message
    assert len(client.get("/api/products").json()) == 10


def test_a_number_field_with_text_is_refused(client):
    assert "price" in fields(client.post("/api/products", json={**LAPTOP, "price": "abc"}))


def test_editing_grade_battery_price_and_stock_shows_in_the_store(client):
    ipad = client.get("/api/products/d07").json()

    response = client.put("/api/products/d07", json={**ipad, "grade": "B", "battery": 80, "price": 5_500_000, "stock": 0})

    assert response.status_code == 200
    updated = client.get("/api/products/d07").json()
    assert (updated["id"], updated["grade"], updated["battery"], updated["price"], updated["stock"]) == ("d07", "B", 80, 5_500_000, 0)
    order = client.post(
        "/api/orders",
        json={
            "customer": {"name": "An", "phone": "0901234567", "email": "an@example.com", "address": "Quận 1"},
            "items": [{"product_id": "d07", "quantity": 1}],
        },
    )
    assert order.status_code == 409


def test_an_invalid_edit_changes_nothing(client):
    ipad = client.get("/api/products/d07").json()

    assert fields(client.put("/api/products/d07", json={**ipad, "battery": 150})) == {"battery": "Enter battery health from 0 to 100"}
    assert client.get("/api/products/d07").json() == ipad


def test_editing_an_unknown_product_returns_404(client):
    assert client.put("/api/products/d99", json=LAPTOP).status_code == 404


def test_next_product_id_continues_the_seed_pattern():
    assert next_product_id(["d01", "d10"]) == "d11"
    assert next_product_id(["d09", "d99"]) == "d100"
    assert next_product_id([]) == "d01"
