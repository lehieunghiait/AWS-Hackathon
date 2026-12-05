import type { Category, Grade, Product } from './types'

/** Category slugs as stored in the seed, with the English interface labels. */
export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'laptop', label: 'Laptop' },
  { value: 'dien-thoai', label: 'Phone' },
  { value: 'may-tinh-bang', label: 'Tablet' },
  { value: 'phu-kien', label: 'Accessory' },
]

export const GRADES: { value: Grade; meaning: string }[] = [
  { value: 'A', meaning: 'Like new' },
  { value: 'B', meaning: 'Light wear' },
  { value: 'C', meaning: 'Visible wear' },
  { value: 'Parts', meaning: 'For parts' },
]

export function categoryLabel(category: Category): string {
  return CATEGORIES.find((item) => item.value === category)?.label ?? category
}

export function gradeMeaning(grade: Grade): string {
  return GRADES.find((item) => item.value === grade)?.meaning ?? grade
}

/** Laptops, phones and tablets have a battery health value; accessories have none. */
export function hasBattery(category: Category): boolean {
  return category !== 'phu-kien'
}

export type SortKey = 'featured' | 'price-asc' | 'price-desc' | 'battery-desc' | 'battery-asc'

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'battery-desc', label: 'Battery: high to low' },
  { value: 'battery-asc', label: 'Battery: low to high' },
]

/** Products without a battery value (accessories) go after every device in both directions, never as 0 %. */
function byBattery(direction: 1 | -1) {
  return (a: Product, b: Product): number => {
    if (a.battery === null || b.battery === null) return (a.battery === null ? 1 : 0) - (b.battery === null ? 1 : 0)
    return direction * (a.battery - b.battery)
  }
}

/** Returns a new sorted list; equal values keep the incoming order (product id order from the API). */
export function sortProducts(products: Product[], sort: SortKey): Product[] {
  const list = [...products]
  switch (sort) {
    case 'price-asc':
      return list.sort((a, b) => a.price - b.price)
    case 'price-desc':
      return list.sort((a, b) => b.price - a.price)
    case 'battery-desc':
      return list.sort(byBattery(-1))
    case 'battery-asc':
      return list.sort(byBattery(1))
    case 'featured':
      return list
  }
}

export interface ProductFilter {
  search: string
  category: Category | 'all'
  grade: Grade | 'all'
}

export const NO_FILTER: ProductFilter = { search: '', category: 'all', grade: 'all' }

function normalize(text: string): string {
  return text.normalize('NFC').toLowerCase()
}

/** Name contains the search text (case-insensitive, trimmed) AND category matches AND grade matches. */
export function filterProducts(products: Product[], filter: ProductFilter): Product[] {
  const query = normalize(filter.search.trim())
  return products.filter(
    (product) =>
      (query === '' || normalize(product.name).includes(query)) &&
      (filter.category === 'all' || product.category === filter.category) &&
      (filter.grade === 'all' || product.grade === filter.grade),
  )
}
