export type Category = 'laptop' | 'dien-thoai' | 'may-tinh-bang' | 'phu-kien'

export type Grade = 'A' | 'B' | 'C' | 'Parts'

/** A product exactly as the API returns it (same fields as seed/seed-products.json). */
export interface Product {
  id: string
  name: string
  category: Category
  grade: Grade
  battery: number | null
  price: number
  stock: number
  description: string
  image: string | null
}
