import { cleanup, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import seed from '../../seed/seed-products.json'
import ProductCard from '../src/components/ProductCard'
import type { Product } from '../src/types'

const byId = (id: string) => (seed.products as Product[]).find((product) => product.id === id)!

function renderCard(product: Product) {
  return render(
    <MemoryRouter>
      <ProductCard product={product} />
    </MemoryRouter>,
  )
}

afterEach(cleanup)

describe('ProductCard', () => {
  it('shows photo, name, price, grade badge and battery percentage as a number', () => {
    renderCard(byId('d05'))

    expect(screen.getByRole('img', { name: 'Google Pixel 6' }).getAttribute('src')).toBe('/images/pixel-6.jpg')
    expect(screen.getByRole('heading', { name: 'Google Pixel 6' })).toBeTruthy()
    expect(screen.getByTestId('product-card-price').textContent).toBe('4.900.000\u00a0₫')
    expect(screen.getByTestId('grade-badge').textContent).toBe('BLight wear')
    expect(screen.getByTestId('product-card-battery').textContent).toContain('84%')
    expect(screen.getByText('8 in stock')).toBeTruthy()
    expect(screen.getByRole('link').getAttribute('href')).toBe('/products/d05')
  })

  it('shows no battery value for accessories', () => {
    renderCard(byId('d09'))

    expect(screen.queryByTestId('product-card-battery')).toBeNull()
    expect(screen.getByTestId('product-card-price').textContent).toBe('190.000\u00a0₫')
  })

  it('marks sold-out devices', () => {
    renderCard(byId('d03'))

    expect(screen.getByTestId('product-card-sold-out').textContent).toBe('Sold out')
    expect(screen.queryByText(/in stock/)).toBeNull()
  })
})
