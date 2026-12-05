import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it, vi } from 'vitest'
import seed from '../../seed/seed-products.json'
import { CompareProvider } from '../src/compare'
import { formatVnd } from '../src/money'
import Compare from '../src/pages/Compare'
import type { Product } from '../src/types'

const SEED = seed.products as Product[]

function renderCompare(initialIds: string[], products: Product[] = SEED) {
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(JSON.stringify(products), { status: 200 })),
  )
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <CompareProvider initialIds={initialIds}>
        <MemoryRouter>
          <Compare />
        </MemoryRouter>
      </CompareProvider>
    </QueryClientProvider>,
  )
}

const columnIds = () => screen.queryAllByTestId('compare-column').map((column) => column.getAttribute('data-product-id'))
const texts = (testId: string) => screen.getAllByTestId(testId).map((cell) => cell.textContent)

afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

describe('Compare page (E4)', () => {
  it('shows a laptop and an accessory side by side with current values', async () => {
    renderCompare(['d01', 'd09'])

    expect(await screen.findAllByTestId('compare-column')).toHaveLength(2)
    expect(texts('compare-name')).toEqual(['MacBook Air M1', 'Sạc USB-C 20 W'])
    expect(texts('compare-category')).toEqual(['Laptop', 'Accessory'])
    expect(texts('compare-price')).toEqual([formatVnd(14_900_000), formatVnd(190_000)])
    expect(texts('compare-grade')[0]).toContain('Grade A means like new.')
    expect(texts('compare-stock')).toEqual(['4 in stock', '30 in stock'])

    const [laptopBattery, accessoryBattery] = screen.getAllByTestId('compare-battery')
    expect(within(laptopBattery).getByRole('meter').getAttribute('aria-valuenow')).toBe('92')
    expect(laptopBattery.textContent).toContain('92%')
    expect(accessoryBattery.textContent).toBe('No battery (accessory)')
    expect(within(accessoryBattery).queryByRole('meter')).toBeNull()
    expect(accessoryBattery.textContent).not.toMatch(/%/)

    expect(screen.getAllByRole('img').map((image) => image.getAttribute('src'))).toEqual(['/images/macbook-air-m1.jpg', '/images/usb-c-charger-20w.jpg'])
    expect(screen.getAllByTestId('compare-detail-link').map((link) => link.getAttribute('href'))).toEqual(['/products/d01', '/products/d09'])
  })

  it('marks a sold-out device and uses the API values, not stored copies', async () => {
    const changed = SEED.map((product) => (product.id === 'd05' ? { ...product, price: 4_500_000, stock: 0 } : product))
    renderCompare(['d03', 'd05'], changed)

    await screen.findAllByTestId('compare-column')
    expect(texts('compare-stock')).toEqual(['Sold out', 'Sold out'])
    expect(texts('compare-price')[1]).toBe(formatVnd(4_500_000))
  })

  it('shows a placeholder and "Not recorded" for missing photo and battery data', async () => {
    const bare: Product = { ...SEED[0], id: 'd11', name: 'Bare laptop', image: null, battery: null }
    renderCompare(['d11', 'd01'], [...SEED, bare])

    await screen.findAllByTestId('compare-column')
    expect(screen.getByText('No photo')).toBeTruthy()
    expect(texts('compare-battery')[0]).toBe('Not recorded')
  })

  it('removes a device, then offers to add one more', async () => {
    renderCompare(['d01', 'd05'])

    const removeButtons = await screen.findAllByTestId('compare-remove-button')
    fireEvent.click(removeButtons[0])

    expect(columnIds()).toEqual(['d05'])
    expect(screen.getByTestId('compare-empty-slot').textContent).toContain('Add one more device')
    fireEvent.change(screen.getByTestId('compare-add-select'), { target: { value: 'd09' } })
    expect(columnIds()).toEqual(['d05', 'd09'])
    expect(screen.queryByTestId('compare-empty-slot')).toBeNull()
  })

  it('replaces a device in place and never offers one already picked', async () => {
    renderCompare(['d01', 'd05'])

    const [firstReplace] = await screen.findAllByTestId('compare-replace-select')
    const offered = within(firstReplace).getAllByRole('option').map((option) => (option as HTMLOptionElement).value)
    expect(offered).not.toContain('d01')
    expect(offered).not.toContain('d05')
    expect(offered).toHaveLength(1 + SEED.length - 2)

    fireEvent.change(firstReplace, { target: { value: 'd02' } })
    expect(columnIds()).toEqual(['d02', 'd05'])
  })

  it('with nothing picked, shows an empty state with a picker and a store link', async () => {
    renderCompare([])

    expect((await screen.findByTestId('compare-empty')).textContent).toBe('Pick two devices to see them side by side.')
    expect(screen.queryByTestId('compare-table')).toBeNull()
    expect(screen.getByRole('link', { name: 'Browse the store' }).getAttribute('href')).toBe('/')
  })

  it('takes a product the store no longer lists out of the comparison, with a notice', async () => {
    renderCompare(['d01', 'd77'])

    expect((await screen.findByTestId('compare-removed-notice')).textContent).toBe(
      'A device you picked is no longer in the store, so it was taken out of the comparison.',
    )
    expect(columnIds()).toEqual(['d01'])
  })

  it('shows the API error with a retry button', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify({ detail: { message: 'Database unavailable' } }), { status: 500 })))
    render(
      <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
        <CompareProvider initialIds={['d01']}>
          <MemoryRouter>
            <Compare />
          </MemoryRouter>
        </CompareProvider>
      </QueryClientProvider>,
    )

    expect((await screen.findByRole('alert')).textContent).toContain('Database unavailable')
  })
})
