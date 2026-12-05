import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import AdminOrders from '../src/pages/AdminOrders'
import type { Order } from '../src/types'

const order = (status: Order['status'], next: Order['next_statuses']): Order => ({
  code: 'TO-000001',
  customer_name: 'Nguyễn Văn An',
  phone: '0901234567',
  email: 'an@example.com',
  address: '12 Lê Lợi',
  lines: [{ product_id: 'd05', product_name: 'Google Pixel 6', quantity: 2, unit_price: 4900000, line_total: 9800000 }],
  subtotal: 9800000,
  shipping_fee: 0,
  total: 9800000,
  status,
  next_statuses: next,
  created_at: '2026-12-05T08:00:00Z',
})

function renderOrders(start: Order) {
  const calls: { url: string; method: string; body: unknown }[] = []
  let current = start
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      const method = init?.method ?? 'GET'
      calls.push({ url, method, body: init?.body ? JSON.parse(String(init.body)) : null })
      if (method === 'PATCH') {
        current = order('Cancelled', []) // the backend keeps the change, so the refetch sees it
        return new Response(JSON.stringify(current), { status: 200 })
      }
      return new Response(JSON.stringify([current]), { status: 200 })
    }),
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <AdminOrders />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return calls
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AdminOrders status actions (E2.1, E2.2)', () => {
  it('offers only the moves the backend allows', async () => {
    renderOrders(order('Shipping', ['Completed', 'Cancelled']))

    expect((await screen.findByTestId('admin-order-status-completed')).textContent).toBe('Mark as completed')
    expect(screen.getByTestId('admin-order-status-cancelled').textContent).toBe('Cancel order')
    expect(screen.queryByTestId('admin-order-status-shipping')).toBeNull()
  })

  it('asks for confirmation before cancelling and sends nothing when the owner keeps the order', async () => {
    const calls = renderOrders(order('New', ['Shipping', 'Cancelled']))

    fireEvent.click(await screen.findByTestId('admin-order-status-cancelled'))
    expect(screen.getByText('Cancel TO-000001? Its items go back in stock.')).toBeTruthy()
    fireEvent.click(screen.getByTestId('admin-order-keep'))

    expect(screen.queryByTestId('admin-order-confirm-cancel')).toBeNull()
    expect(calls.some((call) => call.method === 'PATCH')).toBe(false)
  })

  it('sends one cancellation after confirmation', async () => {
    const calls = renderOrders(order('New', ['Shipping', 'Cancelled']))

    fireEvent.click(await screen.findByTestId('admin-order-status-cancelled'))
    fireEvent.click(screen.getByTestId('admin-order-confirm-cancel'))

    expect((await screen.findByTestId('status-badge', {}, { timeout: 2000 })).textContent).toBeTruthy()
    await screen.findByText('Final')
    expect(screen.getByTestId('status-badge').textContent).toBe('Cancelled')
    const patches = calls.filter((call) => call.method === 'PATCH')
    expect(patches).toEqual([{ url: '/api/orders/TO-000001/status', method: 'PATCH', body: { status: 'Cancelled' } }])
  })

  it('shows final orders without actions', async () => {
    renderOrders(order('Completed', []))

    expect(await screen.findByText('Final')).toBeTruthy()
    expect(screen.queryByRole('button')).toBeNull()
  })
})
