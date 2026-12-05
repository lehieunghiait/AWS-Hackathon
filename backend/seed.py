"""npm run seed: reset the database to seed/seed-products.json and delete every order."""

from app.db import db_path_from_env, make_engine, reset_db


def main() -> None:
    path = db_path_from_env()
    engine = make_engine(path)
    count = reset_db(engine)
    engine.dispose()
    print(f"Database reset: {count} sample products loaded, all orders deleted ({path})")


if __name__ == "__main__":
    main()
