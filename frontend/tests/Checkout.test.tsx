import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { CartProvider, type CartLine } from '../src/cart'
import Checkout from '../src/pages/Checkout'
import type { Quote } from '../src/types'

const line: CartLine = { product_id: 'd09', name: 'Sạc USB-C 20 W', image: null, price: 190000, stock: 30, quantity: 1 }
const quote: Quote = {
  lines: [{ product_id: 'd09', name: 'Sạc USB-C 20 W', image: null, unit_price: 190000, quantity: 1, stock: 30, line_total: 190000, problem: null }],
  subtotal: 190000,
  shipping_fee: 30000,
  total: 220000,
  can_order: true,
  free_shipping_from: 500000,
}

function renderCheckout() {
  const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === '/api/cart/quote') return new Response(JSON.stringify(quote), { status: 200 })
    return new Response(JSON.stringify({ detail: { message: 'Unexpected request' } }), { status: 500 })
  })
  vi.stubGlobal('fetch', fetchMock)
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CartProvider initialLines={[line]}>
        <MemoryRouter initialEntries={['/checkout']}>
          <Checkout />
        </MemoryRouter>
      </CartProvider>
    </QueryClientProvider>,
  )
  return fetchMock
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Checkout', () => {
  it('shows the totals computed by the backend', async () => {
    renderCheckout()

    expect((await screen.findByTestId('checkout-total')).textContent).toBe('220.000\u00a0₫')
    expect(screen.getByTestId('checkout-shipping').textContent).toBe('30.000\u00a0₫')
  })

  it('shows an error under each empty field and sends no order', async () => {
    const fetchMock = renderCheckout()
    await screen.findByTestId('checkout-total')

    fireEvent.click(screen.getByTestId('checkout-submit-button'))

    expect((await screen.findByTestId('checkout-name-error')).textContent).toBe('Enter your name')
    expect(screen.getByTestId('checkout-phone-error').textContent).toBe('Enter your phone number')
    expect(screen.getByTestId('checkout-email-error').textContent).toBe('Enter your email')
    expect(screen.getByTestId('checkout-address-error').textContent).toBe('Enter your address')
    expect(fetchMock.mock.calls.some(([url]) => String(url) === '/api/orders')).toBe(false)
  })

  it('refuses an invalid phone and email with a message under each field and sends no order (E1.3)', async () => {
    const fetchMock = renderCheckout()
    await screen.findByTestId('checkout-total')

    fireEvent.change(screen.getByTestId('checkout-name-input'), { target: { value: 'Lan' } })
    fireEvent.change(screen.getByTestId('checkout-phone-input'), { target: { value: '9012345678' } })
    fireEvent.change(screen.getByTestId('checkout-email-input'), { target: { value: 'buyer@' } })
    fireEvent.change(screen.getByTestId('checkout-address-input'), { target: { value: '1 Lê Lợi' } })
    fireEvent.click(screen.getByTestId('checkout-submit-button'))

    expect((await screen.findByTestId('checkout-phone-error')).textContent).toBe('Enter a 10-digit phone number starting with 0')
    expect(screen.getByTestId('checkout-email-error').textContent).toBe('Enter an email like name@domain.com')
    expect(screen.queryByTestId('checkout-name-error')).toBeNull()
    expect(fetchMock.mock.calls.some(([url]) => String(url) === '/api/orders')).toBe(false)
  })

  it('treats a field with only spaces as empty', async () => {
    renderCheckout()
    await screen.findByTestId('checkout-total')

    fireEvent.change(screen.getByTestId('checkout-name-input'), { target: { value: '   ' } })
    fireEvent.click(screen.getByTestId('checkout-submit-button'))

    expect((await screen.findByTestId('checkout-name-error')).textContent).toBe('Enter your name')
  })
})
