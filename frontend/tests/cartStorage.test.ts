import { describe, expect, it } from 'vitest'
import { restoreLines, type CartLine } from '../src/cart'
import { CART_STORAGE_KEY, loadCart, parseStoredCart, saveCart } from '../src/cartStorage'

// An in-memory Storage passed in explicitly. Node 25 defines its own global localStorage, which
// does nothing without --localstorage-file and hides jsdom's, so the tests do not rely on either.
class MemoryStorage implements Storage {
  private items = new Map<string, string>()
  get length() {
    return this.items.size
  }
  clear() {
    this.items.clear()
  }
  getItem(key: string) {
    return this.items.get(key) ?? null
  }
  key(index: number) {
    return [...this.items.keys()][index] ?? null
  }
  removeItem(key: string) {
    this.items.delete(key)
  }
  setItem(key: string, value: string) {
    this.items.set(key, String(value))
  }
}

describe('cart storage', () => {
  it('saves only product ids and quantities and loads them back', () => {
    const storage = new MemoryStorage()
    const line: CartLine = { product_id: 'd05', quantity: 2, name: 'Google Pixel 6', image: 'images/pixel-6.jpg', price: 4900000, stock: 8 }

    saveCart([line], storage)

    expect(JSON.parse(storage.getItem(CART_STORAGE_KEY)!)).toEqual([{ product_id: 'd05', quantity: 2 }])
    expect(loadCart(storage)).toEqual([{ product_id: 'd05', quantity: 2 }])
  })

  it('removes the stored value when the cart is empty', () => {
    const storage = new MemoryStorage()
    saveCart([{ product_id: 'd05', quantity: 1 }], storage)
    saveCart([], storage)

    expect(storage.getItem(CART_STORAGE_KEY)).toBeNull()
  })

  it('gives an empty cart for unreadable or wrongly shaped data', () => {
    for (const raw of ['not json{', '{"product_id":"d05","quantity":1}', 'null', '42', '"text"']) {
      expect(parseStoredCart(raw)).toEqual([])
    }
    const storage = new MemoryStorage()
    storage.setItem(CART_STORAGE_KEY, '[{oops')
    expect(loadCart(storage)).toEqual([])
  })

  it('drops bad entries and keeps the good ones', () => {
    const raw = JSON.stringify([
      { product_id: 'd05', quantity: 2 },
      { product_id: 'd04', quantity: 0 },
      { product_id: 'd04', quantity: -1 },
      { product_id: 'd01', quantity: 1.5 },
      { product_id: 'd02', quantity: '3' },
      { product_id: '', quantity: 1 },
      { product_id: 7, quantity: 1 },
      { quantity: 1 },
      null,
      'd09',
      { product_id: 'd10', quantity: 5000 },
    ])

    expect(parseStoredCart(raw)).toEqual([{ product_id: 'd05', quantity: 2 }])
  })

  it('adds repeated product ids together', () => {
    expect(parseStoredCart(JSON.stringify([{ product_id: 'd09', quantity: 2 }, { product_id: 'd09', quantity: 3 }]))).toEqual([
      { product_id: 'd09', quantity: 5 },
    ])
  })

  it('rebuilds cart lines without prices; the backend quote fills in names, photos, prices and stock', () => {
    expect(restoreLines([{ product_id: 'd04', quantity: 5 }])).toEqual([
      { product_id: 'd04', quantity: 5, name: '', image: null, price: 0, stock: 5 },
    ])
  })

  it('keeps working when storage is missing or broken', () => {
    const broken = { getItem: () => { throw new Error('blocked') }, setItem: () => { throw new Error('full') } } as unknown as Storage

    expect(loadCart(null)).toEqual([])
    expect(loadCart(broken)).toEqual([])
    expect(() => saveCart([{ product_id: 'd05', quantity: 1 }], null)).not.toThrow()
    expect(() => saveCart([{ product_id: 'd05', quantity: 1 }], broken)).not.toThrow()
  })
})
