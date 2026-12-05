"""A new database seeds itself, data survives a restart, npm run seed resets it, photos are served."""

import json

from sqlalchemy import func, insert, select, update

import seed
from app.db import SEED_FILE, init_db, make_engine, orders, products, reset_db

SEED_PRODUCTS = json.loads(SEED_FILE.read_text(encoding="utf-8"))["products"]


def count_orders(engine) -> int:
    with engine.connect() as conn:
        return conn.execute(select(func.count()).select_from(orders)).scalar_one()


def add_order(conn) -> None:
    conn.execute(
        insert(orders).values(
            code="TO-000001",
            customer_name="Lan",
            phone="0901234567",
            email="lan@example.com",
            address="1 Le Loi, District 1",
            subtotal=190000,
            shipping_fee=30000,
            total=220000,
            status="New",
            created_at="2026-12-05T03:00:00Z",
        )
    )


def test_new_database_has_the_ten_seed_products_unchanged(client):
    response = client.get("/api/products")

    assert response.status_code == 200
    by_id = {product["id"]: product for product in response.json()}
    assert len(by_id) == 10
    for product in SEED_PRODUCTS:
        assert by_id[product["id"]] == product


def test_new_database_has_no_orders(app):
    assert count_orders(app.state.engine) == 0


def test_one_product_is_read_by_id(client):
    response = client.get("/api/products/d09")

    assert response.status_code == 200
    assert response.json()["name"] == "Sạc USB-C 20 W"
    assert response.json()["battery"] is None


def test_unknown_product_returns_404_with_a_message(client):
    response = client.get("/api/products/d99")

    assert response.status_code == 404
    assert response.json()["detail"]["message"] == "This device was not found."


def test_data_survives_a_restart(db_path):
    engine = make_engine(db_path)
    assert init_db(engine) is True
    with engine.begin() as conn:
        conn.execute(update(products).where(products.c.id == "d01").values(stock=1))
        add_order(conn)
    engine.dispose()

    engine = make_engine(db_path)
    assert init_db(engine) is False
    with engine.connect() as conn:
        assert conn.execute(select(products.c.stock).where(products.c.id == "d01")).scalar_one() == 1
    assert count_orders(engine) == 1
    engine.dispose()


def test_reset_restores_the_sample_data_and_deletes_every_order(db_path):
    engine = make_engine(db_path)
    init_db(engine)
    with engine.begin() as conn:
        conn.execute(update(products).values(stock=0))
        add_order(conn)

    assert reset_db(engine) == 10

    with engine.connect() as conn:
        stocks = dict(conn.execute(select(products.c.id, products.c.stock)).all())
    assert stocks == {product["id"]: product["stock"] for product in SEED_PRODUCTS}
    assert count_orders(engine) == 0
    engine.dispose()


def test_seed_command_resets_the_database_named_by_TO_DB_PATH(db_path, monkeypatch, capsys):
    engine = make_engine(db_path)
    init_db(engine)
    with engine.begin() as conn:
        add_order(conn)
    engine.dispose()
    monkeypatch.setenv("TO_DB_PATH", str(db_path))

    seed.main()

    engine = make_engine(db_path)
    assert count_orders(engine) == 0
    engine.dispose()
    assert "10 sample products" in capsys.readouterr().out


def test_product_photos_are_served(client):
    response = client.get("/images/macbook-air-m1.jpg")

    assert response.status_code == 200
    assert response.headers["content-type"] == "image/jpeg"


def test_photo_choices_are_the_seed_images(client):
    images = client.get("/api/images").json()

    assert len(images) == 10
    assert {product["image"] for product in SEED_PRODUCTS} == set(images)


def test_photo_credits_are_available(client):
    markdown = client.get("/api/credits").json()["markdown"]

    assert "Wikimedia Commons" in markdown
