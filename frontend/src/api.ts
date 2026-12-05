import type { Product } from './types'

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

export const api = {
  getProducts: () => request<Product[]>('/api/products'),
  getProduct: (id: string) => request<Product>(`/api/products/${encodeURIComponent(id)}`),
  getImages: () => request<string[]>('/api/images'),
  getCredits: () => request<{ markdown: string }>('/api/credits'),
}
