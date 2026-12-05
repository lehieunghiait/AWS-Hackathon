import { describe, expect, it } from 'vitest'
import { productRules, toFormValues, toProductInput, type ProductFormValues } from '../src/productForm'

const laptop: ProductFormValues = {
  name: '  Lenovo ThinkPad X1 Carbon ',
  category: 'laptop',
  grade: 'A',
  battery: '90',
  price: '12500000',
  stock: '2',
  description: ' Core i7 ',
  image: 'images/thinkpad-t14.jpg',
}

describe('toProductInput', () => {
  it('turns the form text into the API fields', () => {
    expect(toProductInput(laptop)).toEqual({
      name: 'Lenovo ThinkPad X1 Carbon',
      category: 'laptop',
      grade: 'A',
      battery: 90,
      price: 12500000,
      stock: 2,
      description: 'Core i7',
      image: 'images/thinkpad-t14.jpg',
    })
  })

  it('sends no battery for accessories and null for an empty photo', () => {
    const input = toProductInput({ ...laptop, category: 'phu-kien', battery: '80', image: '' })

    expect(input.battery).toBeNull()
    expect(input.image).toBeNull()
  })

  it('sends null for numbers that are not whole numbers, so the backend refuses them', () => {
    expect(toProductInput({ ...laptop, price: '12.5', stock: '', battery: 'abc' })).toMatchObject({ price: null, stock: null, battery: null })
  })
})

describe('productRules', () => {
  it('requires battery health from 0 to 100 for laptops, phones and tablets', () => {
    expect(productRules.battery('', laptop)).toBe('Enter battery health from 0 to 100')
    expect(productRules.battery('101', laptop)).toBe('Enter battery health from 0 to 100')
    expect(productRules.battery('0', laptop)).toBe(true)
    expect(productRules.battery('100', laptop)).toBe(true)
  })

  it('does not ask accessories for a battery', () => {
    expect(productRules.battery('', { ...laptop, category: 'phu-kien' })).toBe(true)
  })

  it('checks name, category, grade, price and stock', () => {
    expect(productRules.name('   ')).toBe('Enter a name')
    expect(productRules.category('')).toBe('Choose a category')
    expect(productRules.grade('')).toBe('Choose a grade')
    expect(productRules.price('0')).toBe('Enter a price above 0')
    expect(productRules.price('190000')).toBe(true)
    expect(productRules.stock('-1')).toBe('Enter a stock of 0 or more')
    expect(productRules.stock('0')).toBe(true)
  })
})

describe('toFormValues', () => {
  it('fills the edit form from a product, with an empty battery for accessories', () => {
    const values = toFormValues({
      id: 'd09',
      name: 'Sạc USB-C 20 W',
      category: 'phu-kien',
      grade: 'A',
      battery: null,
      price: 190000,
      stock: 30,
      description: '',
      image: 'images/usb-c-charger-20w.jpg',
    })

    expect(values).toMatchObject({ battery: '', price: '190000', stock: '30', image: 'images/usb-c-charger-20w.jpg' })
  })
})
