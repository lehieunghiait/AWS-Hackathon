import { createContext, useContext, useEffect, useMemo, useReducer, type ReactNode } from 'react'
import { loadCart, saveCart, type StoredItem } from './cartStorage'
import type { Product, QuoteLine } from './types'

/** One cart line: what the customer picked, plus a display copy of the product. The backend re-checks price and stock. */
export interface CartLine {
  product_id: string
  name: string
  image: string | null
  price: number
  stock: number
  quantity: number
}

export type CartAction =
  | { type: 'add'; product: Product; quantity: number }
  | { type: 'setQuantity'; productId: string; quantity: number }
  | { type: 'remove'; productId: string }
  | { type: 'clear' }
  | { type: 'sync'; lines: QuoteLine[] }

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}

export function cartReducer(lines: CartLine[], action: CartAction): CartLine[] {
  switch (action.type) {
    case 'add': {
      const { product } = action
      const wanted = Math.floor(action.quantity)
      if (product.stock <= 0 || !Number.isFinite(wanted) || wanted < 1) return lines
      const existing = lines.find((line) => line.product_id === product.id)
      const line: CartLine = {
        product_id: product.id,
        name: product.name,
        image: product.image,
        price: product.price,
        stock: product.stock,
        quantity: Math.min((existing?.quantity ?? 0) + wanted, product.stock),
      }
      return existing ? lines.map((item) => (item.product_id === product.id ? line : item)) : [...lines, line]
    }
    case 'setQuantity': {
      const wanted = Math.floor(action.quantity)
      if (!Number.isFinite(wanted)) return lines
      return lines.map((line) =>
        line.product_id === action.productId ? { ...line, quantity: clamp(wanted, 1, Math.max(line.stock, 1)) } : line,
      )
    }
    case 'remove':
      return lines.filter((line) => line.product_id !== action.productId)
    case 'clear':
      return []
    case 'sync': {
      // Refresh the display copy (name, photo, price, stock) from the backend quote; quantities stay as chosen.
      const current = new Map(action.lines.filter((line) => line.problem !== 'not_found').map((line) => [line.product_id, line]))
      return lines.map((line) => {
        const fresh = current.get(line.product_id)
        return fresh ? { ...line, name: fresh.name, image: fresh.image, price: fresh.unit_price, stock: fresh.stock } : line
      })
    }
  }
}

/** The header count: every unit, not every line. */
export function unitCount(lines: CartLine[]): number {
  return lines.reduce((sum, line) => sum + line.quantity, 0)
}

export function quantityInCart(lines: CartLine[], productId: string): number {
  return lines.find((line) => line.product_id === productId)?.quantity ?? 0
}

interface CartContextValue {
  lines: CartLine[]
  count: number
  quantityOf: (productId: string) => number
  dispatch: (action: CartAction) => void
}

const CartContext = createContext<CartContextValue | null>(null)

/**
 * Lines rebuilt from storage have no display copy yet: name, photo and price come from the backend quote
 * (the `sync` action). Stock starts at the stored quantity so nothing is cut before the quote arrives.
 */
export function restoreLines(items: StoredItem[]): CartLine[] {
  return items.map(({ product_id, quantity }) => ({ product_id, quantity, name: '', image: null, price: 0, stock: quantity }))
}

/** Without `initialLines` the cart is loaded from and saved to localStorage; tests pass their own lines instead. */
export function CartProvider({ children, initialLines }: { children: ReactNode; initialLines?: CartLine[] }) {
  const persist = initialLines === undefined
  const [lines, dispatch] = useReducer(cartReducer, undefined, () => initialLines ?? restoreLines(loadCart()))
  useEffect(() => {
    if (persist) saveCart(lines)
  }, [lines, persist])
  const value = useMemo(
    () => ({ lines, count: unitCount(lines), quantityOf: (id: string) => quantityInCart(lines, id), dispatch }),
    [lines],
  )
  return <CartContext.Provider value={value}>{children}</CartContext.Provider>
}

export function useCart(): CartContextValue {
  const value = useContext(CartContext)
  if (!value) throw new Error('useCart must be used inside CartProvider')
  return value
}
