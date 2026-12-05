import type { ProductInput } from './api'
import { hasBattery } from './catalog'
import type { Category, Grade, Product } from './types'

/** Form state: numbers stay text while the owner types; they are checked and converted on save. */
export interface ProductFormValues {
  name: string
  category: Category | ''
  grade: Grade | ''
  battery: string
  price: string
  stock: string
  description: string
  image: string
}

export function toFormValues(product?: Product): ProductFormValues {
  return {
    name: product?.name ?? '',
    category: product?.category ?? '',
    grade: product?.grade ?? '',
    battery: product?.battery == null ? '' : String(product.battery),
    price: product ? String(product.price) : '',
    stock: product ? String(product.stock) : '',
    description: product?.description ?? '',
    image: product?.image ?? '',
  }
}

// Disabled fields come back as undefined from react-hook-form.
const wholeNumber = (text: string | undefined): number | null => {
  const trimmed = (text ?? '').trim()
  return /^\d+$/.test(trimmed) ? Number(trimmed) : null
}

export function toProductInput(values: ProductFormValues): ProductInput {
  const accessory = values.category !== '' && !hasBattery(values.category)
  return {
    name: values.name.trim(),
    category: values.category === '' ? null : values.category,
    grade: values.grade === '' ? null : values.grade,
    battery: accessory ? null : wholeNumber(values.battery),
    price: wholeNumber(values.price),
    stock: wholeNumber(values.stock),
    description: values.description.trim(),
    image: values.image === '' ? null : values.image,
  }
}

/** The same rules the backend applies (backend/app/rules.py validate_product), for messages before saving. */
export const productRules = {
  name: (value: string) => (value.trim() === '' ? 'Enter a name' : value.trim().length > 120 ? 'Keep the name under 120 characters' : true),
  category: (value: string) => (value === '' ? 'Choose a category' : true),
  grade: (value: string) => (value === '' ? 'Choose a grade' : true),
  battery: (value: string, values: ProductFormValues) => {
    if (values.category === '' || !hasBattery(values.category)) return true
    const battery = wholeNumber(value)
    return battery !== null && battery <= 100 ? true : 'Enter battery health from 0 to 100'
  },
  price: (value: string) => {
    const price = wholeNumber(value)
    return price !== null && price >= 1 ? true : 'Enter a price above 0'
  },
  stock: (value: string) => (wholeNumber(value) !== null ? true : 'Enter a stock of 0 or more'),
  description: (value: string) => (value.trim().length > 1000 ? 'Keep the description under 1000 characters' : true),
}
