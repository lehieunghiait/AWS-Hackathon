import { describe, expect, it } from 'vitest'
import seed from '../../seed/seed-products.json'
import { categoryLabel, filterProducts, gradeMeaning, hasBattery, NO_FILTER } from '../src/catalog'
import type { Product } from '../src/types'

const products = seed.products as Product[]
const ids = (list: Product[]) => list.map((product) => product.id)

describe('filterProducts on the 10 sample devices', () => {
  it('returns every device without a filter', () => {
    expect(filterProducts(products, NO_FILTER)).toHaveLength(10)
  })

  it('searches by name ignoring upper and lower case', () => {
    expect(ids(filterProducts(products, { ...NO_FILTER, search: 'macbook' }))).toEqual(['d01'])
    expect(ids(filterProducts(products, { ...NO_FILTER, search: 'PIXEL' }))).toEqual(['d05'])
  })

  it('matches Vietnamese names in any case and ignores surrounding spaces', () => {
    expect(ids(filterProducts(products, { ...NO_FILTER, search: '  SẠC  ' }))).toEqual(['d09'])
    expect(ids(filterProducts(products, { ...NO_FILTER, search: 'thế hệ' }))).toEqual(['d07', 'd10'])
  })

  it('filters by category', () => {
    expect(ids(filterProducts(products, { ...NO_FILTER, category: 'dien-thoai' }))).toEqual(['d04', 'd05', 'd06'])
    expect(ids(filterProducts(products, { ...NO_FILTER, category: 'phu-kien' }))).toEqual(['d09', 'd10'])
  })

  it('filters by grade', () => {
    expect(ids(filterProducts(products, { ...NO_FILTER, grade: 'A' }))).toEqual(['d01', 'd04', 'd07', 'd09'])
    expect(ids(filterProducts(products, { ...NO_FILTER, grade: 'Parts' }))).toEqual(['d06'])
  })

  it('combines search, category and grade', () => {
    expect(ids(filterProducts(products, { search: 'dell', category: 'laptop', grade: 'C' }))).toEqual(['d03'])
    expect(ids(filterProducts(products, { search: '', category: 'laptop', grade: 'B' }))).toEqual(['d02'])
    expect(filterProducts(products, { search: 'iphone', category: 'laptop', grade: 'all' })).toEqual([])
  })

  it('returns nothing when no name matches', () => {
    expect(filterProducts(products, { ...NO_FILTER, search: 'nokia' })).toEqual([])
  })
})

describe('labels', () => {
  it('shows the English category names for the seed slugs', () => {
    expect(['laptop', 'dien-thoai', 'may-tinh-bang', 'phu-kien'].map((slug) => categoryLabel(slug as Product['category']))).toEqual([
      'Laptop',
      'Phone',
      'Tablet',
      'Accessory',
    ])
  })

  it('gives each grade its meaning', () => {
    expect(['A', 'B', 'C', 'Parts'].map((grade) => gradeMeaning(grade as Product['grade']))).toEqual([
      'Like new',
      'Light wear',
      'Visible wear',
      'For parts',
    ])
  })

  it('has a battery for laptops, phones and tablets only', () => {
    expect(hasBattery('laptop') && hasBattery('dien-thoai') && hasBattery('may-tinh-bang')).toBe(true)
    expect(hasBattery('phu-kien')).toBe(false)
  })
})
