"""Request bodies. Business checks live in rules.py; these models only fix the shapes and types."""

from pydantic import BaseModel, Field, StrictInt


class CartItem(BaseModel):
    product_id: str
    quantity: StrictInt = Field(ge=1)


class QuoteRequest(BaseModel):
    items: list[CartItem]


class Customer(BaseModel):
    # Optional here so that a missing field gets the friendly message from rules.clean_customer.
    name: str | None = None
    phone: str | None = None
    email: str | None = None
    address: str | None = None


class OrderRequest(BaseModel):
    customer: Customer
    items: list[CartItem] = Field(min_length=1)


class StatusChange(BaseModel):
    status: str


class LookupRequest(BaseModel):
    phone: str | None = None


class ProductInput(BaseModel):
    """Every field the owner sets on add and edit (the id is chosen by the backend and never changes)."""

    name: str | None = None
    category: str | None = None
    grade: str | None = None
    battery: StrictInt | None = None
    price: StrictInt | None = None
    stock: StrictInt | None = None
    description: str | None = ""
    image: str | None = None
