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

export type StockProblem = 'sold_out' | 'not_enough_stock' | 'not_found'

/** One cart line priced by the backend from current product data. */
export interface QuoteLine {
  product_id: string
  name: string
  image: string | null
  unit_price: number
  quantity: number
  stock: number
  line_total: number
  problem: StockProblem | null
}

export interface Quote {
  lines: QuoteLine[]
  subtotal: number
  shipping_fee: number
  total: number
  can_order: boolean
  free_shipping_from: number
}

export type OrderStatus = 'New' | 'Shipping' | 'Completed' | 'Cancelled'

export interface Order {
  code: string
  customer_name: string
  phone: string
  email: string
  address: string
  lines: { product_id: string; product_name: string; quantity: number; unit_price: number; line_total: number }[]
  subtotal: number
  shipping_fee: number
  total: number
  status: OrderStatus
  /** Statuses this order may move to, from the backend's transition policy (Extra E2.1). */
  next_statuses: OrderStatus[]
  created_at: string
}

/** The admin overview (Extra E3.1), computed by the backend from stored orders and current stock. */
export interface AdminOverview {
  /** Sum of stored order totals (shipping included) for every order that is not Cancelled. */
  revenue: number
  /** Every order, whatever its status. */
  order_count: number
  low_stock_at_most: number
  /** Devices with stock at or below the threshold, sold-out ones included; lowest stock first. */
  low_stock: { id: string; name: string; stock: number }[]
}

/** One order as the customer order lookup shows it (Extra E2.3): no customer details. */
export interface LookupOrder {
  code: string
  status: OrderStatus
  created_at: string
  total: number
  items: number
}
