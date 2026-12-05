import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { afterEach, describe, expect, it } from 'vitest'
import seed from '../../seed/seed-products.json'
import { CompareProvider } from '../src/compare'
import ProductCard from '../src/components/ProductCard'
import type { Product } from '../src/types'

const byId = (id: string) => (seed.products as Product[]).find((product) => product.id === id)!

function renderCard(product: Product) {
  return renderCards([product])
}

function renderCards(products: Product[], initialIds: string[] = []) {
  return render(
    <CompareProvider initialIds={initialIds}>
      <MemoryRouter>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </MemoryRouter>
    </CompareProvider>,
  )
}

const compareButton = (id: string) =>
  document.querySelector(`[data-product-id="${id}"] [data-testid="product-card-compare-button"]`) as HTMLButtonElement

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
    expect(screen.getByTestId('product-card-link').getAttribute('href')).toBe('/products/d05')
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

  describe('compare button (E4)', () => {
    it('adds a device once and a second click takes it out again', () => {
      renderCards([byId('d01')])

      expect(compareButton('d01').textContent).toBe('Add to compare')
      fireEvent.click(compareButton('d01'))
      expect(compareButton('d01').textContent).toBe('✓ In compare')
      expect(compareButton('d01').getAttribute('aria-pressed')).toBe('true')

      fireEvent.click(compareButton('d01'))
      expect(compareButton('d01').textContent).toBe('Add to compare')
      expect(compareButton('d01').getAttribute('aria-pressed')).toBe('false')
    })

    it('allows two devices; a third card is disabled until one is removed', () => {
      renderCards([byId('d01'), byId('d02'), byId('d09')])

      fireEvent.click(compareButton('d01'))
      fireEvent.click(compareButton('d02'))

      expect(compareButton('d09').disabled).toBe(true)
      expect(compareButton('d09').textContent).toBe('Compare is full')
      expect(compareButton('d01').disabled).toBe(false)

      fireEvent.click(compareButton('d01'))
      expect(compareButton('d09').disabled).toBe(false)
      fireEvent.click(compareButton('d09'))
      expect(compareButton('d09').textContent).toBe('✓ In compare')
    })

    it('a sold-out device can still be compared', () => {
      renderCards([byId('d03')])

      fireEvent.click(compareButton('d03'))
      expect(compareButton('d03').textContent).toBe('✓ In compare')
    })
  })
})
