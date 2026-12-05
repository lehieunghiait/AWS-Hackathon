import type { AdminOverview, LookupOrder, Order, OrderStatus, Product, Quote } from './types'

/** An API error with the message and per-field messages from {"detail": {"message", "fields"}}. */
export class ApiError extends Error {
  readonly status: number
  readonly fields: Record<string, string>

  constructor(status: number, message: string, fields: Record<string, string> = {}) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.fields = fields
  }
}

const FALLBACK_MESSAGE = 'Something went wrong. Please try again.'

export function toApiError(status: number, body: unknown): ApiError {
  const detail = (body as { detail?: unknown } | null)?.detail
  if (typeof detail === 'string') return new ApiError(status, detail)
  if (detail && typeof detail === 'object' && 'message' in detail) {
    const { message, fields } = detail as { message?: unknown; fields?: unknown }
    const fieldMessages = fields && typeof fields === 'object' ? (fields as Record<string, string>) : {}
    return new ApiError(status, typeof message === 'string' ? message : FALLBACK_MESSAGE, fieldMessages)
  }
  return new ApiError(status, FALLBACK_MESSAGE)
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = init.body ? { 'Content-Type': 'application/json', ...init.headers } : init.headers
  const response = await fetch(path, { ...init, headers })
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) throw toApiError(response.status, body)
  return body as T
}

/** The seed stores photos as paths relative to seed/ ("images/x.jpg"); the backend serves them at /images/x.jpg. */
export function imageUrl(image: string | null): string | null {
  return image ? `/${image}` : null
}

export interface CartItemInput {
  product_id: string
  quantity: number
}

export interface CustomerInput {
  name: string
  phone: string
  email: string
  address: string
}

/** What the owner sends on add and edit; the backend picks the id and checks every field. */
export interface ProductInput {
  name: string
  category: Product['category'] | null
  grade: Product['grade'] | null
  battery: number | null
  price: number | null
  stock: number | null
  description: string
  image: string | null
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) })

export const api = {
  getProducts: () => request<Product[]>('/api/products'),
  getProduct: (id: string) => request<Product>(`/api/products/${encodeURIComponent(id)}`),
  createProduct: (input: ProductInput) => request<Product>('/api/products', json('POST', input)),
  updateProduct: (id: string, input: ProductInput) => request<Product>(`/api/products/${encodeURIComponent(id)}`, json('PUT', input)),
  getImages: () => request<string[]>('/api/images'),
  getCredits: () => request<{ markdown: string }>('/api/credits'),
  quoteCart: (items: CartItemInput[]) => request<Quote>('/api/cart/quote', json('POST', { items })),
  createOrder: (body: { customer: CustomerInput; items: CartItemInput[] }) => request<Order>('/api/orders', json('POST', body)),
  getOrders: () => request<Order[]>('/api/orders'),
  getOrder: (code: string) => request<Order>(`/api/orders/${encodeURIComponent(code)}`),
  changeOrderStatus: (code: string, status: OrderStatus) =>
    request<Order>(`/api/orders/${encodeURIComponent(code)}/status`, json('PATCH', { status })),
  getOverview: () => request<AdminOverview>('/api/admin/overview'),
  lookupOrders: (phone: string) => request<LookupOrder[]>('/api/orders/lookup', json('POST', { phone })),
}
