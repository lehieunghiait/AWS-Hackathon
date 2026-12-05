"""One error body for the whole API: {"detail": {"message": ..., "fields": {...}}}."""

from fastapi import FastAPI, HTTPException, Request
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse


def api_error(status_code: int, message: str, fields: dict[str, str] | None = None) -> HTTPException:
    detail: dict = {"message": message}
    if fields:
        detail["fields"] = fields
    return HTTPException(status_code=status_code, detail=detail)


async def _validation_error(_request: Request, exc: RequestValidationError) -> JSONResponse:
    fields: dict[str, str] = {}
    for error in exc.errors():
        location = [str(part) for part in error.get("loc", ()) if part != "body"]
        fields.setdefault(location[-1] if location else "body", "Enter a valid value")
    return JSONResponse(
        status_code=422,
        content={"detail": {"message": "Check the highlighted fields.", "fields": fields}},
    )


def add_error_handlers(app: FastAPI) -> None:
    app.add_exception_handler(RequestValidationError, _validation_error)
