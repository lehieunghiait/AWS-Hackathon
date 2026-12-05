"""FastAPI app: JSON API under /api, seed photos under /images.

Run with: uv run uvicorn app.main:create_app --factory --app-dir backend
"""

from pathlib import Path

from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles

from .db import IMAGES_DIR, init_db, make_engine
from .errors import add_error_handlers
from .routes import admin, orders, products


def create_app(db_path: Path | str | None = None) -> FastAPI:
    """Build the app on one SQLite file; a new database loads the seed by itself."""
    engine = make_engine(db_path)
    init_db(engine)

    app = FastAPI(title="Take Ownership API")
    app.state.engine = engine
    add_error_handlers(app)

    @app.get("/api/health")
    def health() -> dict:
        return {"status": "ok"}

    app.include_router(products.router)
    app.include_router(orders.router)
    app.include_router(admin.router)
    app.mount("/images", StaticFiles(directory=IMAGES_DIR), name="images")
    return app
