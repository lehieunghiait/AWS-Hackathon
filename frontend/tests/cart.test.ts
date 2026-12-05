import { describe, expect, it } from 'vitest'
import { cartReducer, quantityInCart, unitCount, type CartLine } from '../src/cart'
import type { Product } from '../src/types'

const iphone: Product = {
  id: 'd04',
  name: 'iPhone 13 Pro',
  category: 'dien-thoai',
  grade: 'A',
  battery: 89,
  price: 13500000,
  stock: 3,
  description: '',
  image: 'images/iphone-13-pro.jpg',
}
const charger: Product = { ...iphone, id: 'd09', name: 'Sạc USB-C 20 W', category: 'phu-kien', battery: null, price: 190000, stock: 30 }
const soldOut: Product = { ...iphone, id: 'd03', name: 'Dell XPS 13', stock: 0 }

const add = (lines: CartLine[], product: Product, quantity: number) => cartReducer(lines, { type: 'add', product, quantity })

describe('cartReducer', () => {
  it('adds a new line with the chosen quantity', () => {
    const lines = add([], iphone, 2)

    expect(lines).toHaveLength(1)
    expect(lines[0]).toMatchObject({ product_id: 'd04', quantity: 2, price: 13500000, stock: 3 })
  })

  it('merges a second add of the same product into one line', () => {
    const lines = add(add([], iphone, 1), iphone, 1)

    expect(lines).toHaveLength(1)
    expect(lines[0].quantity).toBe(2)
  })

  it('never puts more than the stock in the cart', () => {
    expect(add(add([], iphone, 2), iphone, 5)[0].quantity).toBe(3)
  })

  it('ignores sold-out products and quantities below 1', () => {
    expect(add([], soldOut, 1)).toEqual([])
    expect(add([], iphone, 0)).toEqual([])
  })

  it('changes a quantity within 1 and the stock', () => {
    const lines = add([], iphone, 1)

    expect(cartReducer(lines, { type: 'setQuantity', productId: 'd04', quantity: 3 })[0].quantity).toBe(3)
    expect(cartReducer(lines, { type: 'setQuantity', productId: 'd04', quantity: 9 })[0].quantity).toBe(3)
    expect(cartReducer(lines, { type: 'setQuantity', productId: 'd04', quantity: 0 })[0].quantity).toBe(1)
  })

  it('removes a line and clears the cart', () => {
    const lines = add(add([], iphone, 1), charger, 2)

    expect(cartReducer(lines, { type: 'remove', productId: 'd04' }).map((line) => line.product_id)).toEqual(['d09'])
    expect(cartReducer(lines, { type: 'clear' })).toEqual([])
  })
})

describe('unitCount', () => {
  it('counts every unit, not every line', () => {
    const lines = add(add([], iphone, 2), charger, 3)

    expect(unitCount(lines)).toBe(5)
    expect(quantityInCart(lines, 'd09')).toBe(3)
    expect(quantityInCart(lines, 'd01')).toBe(0)
  })
})
