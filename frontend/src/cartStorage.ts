/** The cart kept in localStorage across a browser refresh: product ids and quantities only (R-CART-1, R-CART-2). */

export const CART_STORAGE_KEY = 'take-ownership-cart-v1'
const MAX_QUANTITY = 999
const MAX_ID_LENGTH = 64

export interface StoredItem {
  product_id: string
  quantity: number
}

/** Keeps only well-formed entries; repeated ids are added together. Never throws. */
export function parseStoredCart(raw: string | null): StoredItem[] {
  if (!raw) return []
  let data: unknown
  try {
    data = JSON.parse(raw)
  } catch {
    return []
  }
  if (!Array.isArray(data)) return []
  const merged = new Map<string, number>()
  for (const entry of data) {
    if (!entry || typeof entry !== 'object') continue
    const { product_id: id, quantity } = entry as Record<string, unknown>
    if (typeof id !== 'string' || id === '' || id.length > MAX_ID_LENGTH) continue
    if (typeof quantity !== 'number' || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) continue
    merged.set(id, Math.min((merged.get(id) ?? 0) + quantity, MAX_QUANTITY))
  }
  return [...merged].map(([product_id, quantity]) => ({ product_id, quantity }))
}

function browserStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null // storage blocked: the cart simply stays in memory
  }
}

export function loadCart(storage: Storage | null = browserStorage()): StoredItem[] {
  try {
    return parseStoredCart(storage?.getItem(CART_STORAGE_KEY) ?? null)
  } catch {
    return []
  }
}

/** Saves ids and quantities only; an empty cart removes the key. Storage errors are ignored. */
export function saveCart(items: StoredItem[], storage: Storage | null = browserStorage()): void {
  try {
    if (items.length === 0) storage?.removeItem(CART_STORAGE_KEY)
    else storage?.setItem(CART_STORAGE_KEY, JSON.stringify(items.map(({ product_id, quantity }) => ({ product_id, quantity }))))
  } catch {
    // Full or blocked storage: keep working with the cart in memory.
  }
}
