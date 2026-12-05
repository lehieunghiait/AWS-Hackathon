import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { formatVnd } from '../src/money'
import AdminOverview from '../src/pages/AdminOverview'
import type { AdminOverview as Overview } from '../src/types'

function renderOverview(data: Overview | { status: number; body: unknown }) {
  const urls: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (input: RequestInfo | URL) => {
      urls.push(String(input))
      if ('status' in data) return new Response(JSON.stringify(data.body), { status: data.status })
      return new Response(JSON.stringify(data), { status: 200 })
    }),
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter>
        <AdminOverview />
      </MemoryRouter>
    </QueryClientProvider>,
  )
  return urls
}

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('AdminOverview (E3.1)', () => {
  it('shows the backend revenue, order count and low-stock devices', async () => {
    const urls = renderOverview({
      revenue: 5_120_000,
      order_count: 3,
      low_stock_at_most: 3,
      low_stock: [
        { id: 'd03', name: 'Dell XPS 13', stock: 0 },
        { id: 'd04', name: 'iPhone 13 Pro', stock: 3 },
      ],
    })

    expect((await screen.findByTestId('overview-revenue')).textContent).toBe(formatVnd(5_120_000))
    expect(screen.getByTestId('overview-order-count').textContent).toBe('3')
    const rows = screen.getAllByTestId('overview-low-stock-row')
    expect(rows.map((row) => row.getAttribute('data-product-id'))).toEqual(['d03', 'd04'])
    expect(rows[0].textContent).toContain('Sold out')
    expect(rows[1].textContent).not.toContain('Sold out')
    expect(screen.getByText('Devices with 3 or fewer in stock, sold out included.')).toBeTruthy()
    expect(urls).toEqual(['/api/admin/overview'])
  })

  it('handles no orders, zero revenue and no low-stock devices', async () => {
    renderOverview({ revenue: 0, order_count: 0, low_stock_at_most: 3, low_stock: [] })

    expect((await screen.findByTestId('overview-revenue')).textContent).toBe(formatVnd(0))
    expect(screen.getByTestId('overview-order-count').textContent).toBe('0')
    expect(screen.getByText('No orders yet.')).toBeTruthy()
    expect(screen.getByTestId('overview-low-stock-empty').textContent).toBe('No devices are running low.')
    expect(screen.queryAllByTestId('overview-low-stock-row')).toHaveLength(0)
  })

  it('shows the API error with a retry button', async () => {
    renderOverview({ status: 500, body: { detail: { message: 'Database unavailable' } } })

    expect((await screen.findByRole('alert')).textContent).toContain('Database unavailable')
    expect(screen.getByRole('button', { name: 'Try again' })).toBeTruthy()
  })
})
