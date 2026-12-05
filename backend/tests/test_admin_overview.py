"""Extra E3.1: the admin overview reads stored orders and current stock."""

CUSTOMER = {"name": "Nguyễn Văn An", "phone": "0901234567", "email": "an@example.com", "address": "12 Lê Lợi, Quận 1"}
EDITABLE = ("name", "category", "grade", "battery", "price", "stock", "description", "image")


def place(client, items):
    response = client.post("/api/orders", json={"customer": CUSTOMER, "items": items})
    assert response.status_code == 201
    return response.json()


def change(client, code, status):
    response = client.patch(f"/api/orders/{code}/status", json={"status": status})
    assert response.status_code == 200
    return response.json()


def edit(client, product_id, **changes):
    product = client.get(f"/api/products/{product_id}").json()
    body = {field: product[field] for field in EDITABLE} | changes
    assert client.put(f"/api/products/{product_id}", json=body).status_code == 200


def overview(client):
    response = client.get("/api/admin/overview")
    assert response.status_code == 200
    return response.json()


def low_ids(data):
    return [row["id"] for row in data["low_stock"]]


def test_with_no_orders_revenue_and_count_are_zero(client):
    data = overview(client)

    assert data["revenue"] == 0
    assert data["order_count"] == 0
    assert data["low_stock_at_most"] == 3


def test_seed_low_stock_lists_stock_3_and_below_including_sold_out_lowest_first(client):
    data = overview(client)

    # Seed: d03 = 0, d08 = 0, d06 = 2, d04 = 3; d01 = 4 is just above the threshold.
    assert data["low_stock"] == [
        {"id": "d03", "name": "Dell XPS 13", "stock": 0},
        {"id": "d08", "name": "Samsung Galaxy Tab S8 Ultra", "stock": 0},
        {"id": "d06", "name": "Fairphone 4", "stock": 2},
        {"id": "d04", "name": "iPhone 13 Pro", "stock": 3},
    ]
    assert "d01" not in low_ids(data)


def test_revenue_is_the_sum_of_stored_totals_including_shipping(client):
    small = place(client, [{"product_id": "d09", "quantity": 1}])  # 190.000 + 30.000 shipping
    large = place(client, [{"product_id": "d05", "quantity": 1}])  # 4.900.000, free shipping
    assert small["total"] == 220_000
    assert large["total"] == 4_900_000

    data = overview(client)

    assert data["revenue"] == 5_120_000
    assert data["order_count"] == 2


def test_revenue_uses_stored_totals_not_current_prices(client):
    place(client, [{"product_id": "d09", "quantity": 2}])  # 380.000 + 30.000
    edit(client, "d09", price=990_000)

    assert overview(client)["revenue"] == 410_000


def test_cancelled_orders_leave_revenue_but_stay_in_the_order_count(client):
    kept = place(client, [{"product_id": "d09", "quantity": 1}])
    shipped = place(client, [{"product_id": "d10", "quantity": 1}])
    completed = place(client, [{"product_id": "d07", "quantity": 1}])
    cancelled = place(client, [{"product_id": "d05", "quantity": 1}])
    change(client, shipped["code"], "Shipping")
    change(client, completed["code"], "Shipping")
    change(client, completed["code"], "Completed")
    change(client, cancelled["code"], "Cancelled")

    data = overview(client)

    assert data["revenue"] == kept["total"] + shipped["total"] + completed["total"]
    assert data["order_count"] == 4


def test_only_cancelled_orders_give_zero_revenue(client):
    order = place(client, [{"product_id": "d09", "quantity": 1}])
    change(client, order["code"], "Cancelled")

    data = overview(client)

    assert data["revenue"] == 0
    assert data["order_count"] == 1


def test_low_stock_follows_orders_cancellations_and_edits(client):
    order = place(client, [{"product_id": "d01", "quantity": 1}])  # 4 -> 3
    assert {"id": "d01", "name": "MacBook Air M1", "stock": 3} in overview(client)["low_stock"]

    change(client, order["code"], "Cancelled")  # back to 4
    assert "d01" not in low_ids(overview(client))

    edit(client, "d05", stock=0)
    assert low_ids(overview(client))[:3] == ["d03", "d05", "d08"]  # stock 0, then by id


def test_no_low_stock_devices_gives_an_empty_list(client):
    for product_id in ("d03", "d04", "d06", "d08"):
        edit(client, product_id, stock=4)

    assert overview(client)["low_stock"] == []
