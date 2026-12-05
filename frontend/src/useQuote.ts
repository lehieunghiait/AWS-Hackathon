import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useEffect } from 'react'
import { api } from './api'
import { useCart } from './cart'

/** Asks the backend to price the cart (subtotal, shipping, total, stock problems) whenever the cart changes. */
export function useQuote() {
  const { lines, dispatch } = useCart()
  const items = lines.map((line) => ({ product_id: line.product_id, quantity: line.quantity }))
  const quote = useQuery({
    queryKey: ['quote', items],
    queryFn: () => api.quoteCart(items),
    enabled: items.length > 0,
    placeholderData: keepPreviousData,
  })

  useEffect(() => {
    if (quote.data) dispatch({ type: 'sync', lines: quote.data.lines })
  }, [quote.data, dispatch])

  return quote
}
