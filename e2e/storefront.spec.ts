import { expect, test } from '@playwright/test'
import { collectConsoleErrors } from './console'

test.describe('storefront', () => {
  test('home shows the 10 sample devices with photo, price, grade and battery', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/')

    const cards = page.getByTestId('product-card')
    await expect(cards).toHaveCount(10)

    const macbook = page.locator('[data-product-id="d01"]')
    await expect(macbook.getByRole('heading')).toHaveText('MacBook Air M1')
    await expect(macbook.getByTestId('product-card-price')).toHaveText('14.900.000 ₫')
    await expect(macbook.getByTestId('grade-badge')).toContainText('Like new')
    await expect(macbook.getByTestId('product-card-battery')).toContainText('92%')
    await expect(macbook.getByRole('img')).toHaveAttribute('src', '/images/macbook-air-m1.jpg')
    expect(await macbook.getByRole('img').evaluate((img: HTMLImageElement) => img.complete && img.naturalWidth > 0)).toBe(true)

    await expect(page.locator('[data-product-id="d09"]').getByTestId('product-card-battery')).toHaveCount(0)
    await expect(page.getByTestId('product-card-sold-out')).toHaveCount(2)
    await expect(page.locator('[data-product-id="d03"]').getByTestId('product-card-sold-out')).toBeVisible()
    await expect(page.locator('[data-product-id="d08"]').getByTestId('product-card-sold-out')).toBeVisible()
    expect(errors).toEqual([])
  })

  test('search by name and the category and grade filters give the right devices', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/')
    const cards = page.getByTestId('product-card')

    await page.getByTestId('home-search-input').fill('PIXEL')
    await expect(cards).toHaveCount(1)
    await expect(cards.first()).toContainText('Google Pixel 6')

    await page.getByTestId('home-search-input').fill('sạc')
    await expect(cards).toHaveCount(1)
    await expect(cards.first()).toContainText('Sạc USB-C 20 W')

    await page.getByTestId('home-search-input').fill('')
    await page.getByTestId('home-category-select').selectOption('dien-thoai')
    await expect(cards).toHaveCount(3)

    await page.getByTestId('home-grade-select').selectOption('Parts')
    await expect(cards).toHaveCount(1)
    await expect(cards.first()).toContainText('Fairphone 4')

    await page.getByTestId('home-category-select').selectOption('laptop')
    await expect(page.getByText('No devices match your search.')).toBeVisible()

    await page.getByTestId('home-clear-button').click()
    await expect(cards).toHaveCount(10)
    expect(errors).toEqual([])
  })

  test('product page shows the details and adds the chosen quantity to the cart', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/')

    await page.locator('[data-product-id="d05"]').getByTestId('product-card-link').click()
    await expect(page).toHaveURL(/\/products\/d05$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('Google Pixel 6')
    await expect(page.getByText('128 GB, màu xanh Seafoam. Vài vết xước nhẹ ở lưng.')).toBeVisible()
    await expect(page.getByText('Grade B means light wear.')).toBeVisible()
    await expect(page.getByTestId('product-battery')).toContainText('84%')
    await expect(page.getByRole('meter', { name: 'Battery health' })).toHaveAttribute('aria-valuenow', '84')
    await expect(page.getByTestId('product-price')).toHaveText('4.900.000 ₫')
    await expect(page.getByTestId('product-stock')).toHaveText('8 in stock')

    await page.getByRole('button', { name: 'Increase quantity' }).click()
    await expect(page.getByTestId('product-quantity-input')).toHaveValue('2')
    await page.getByTestId('product-add-button').click()
    await expect(page.getByTestId('header-cart-count')).toHaveText('2')
    await expect(page.getByTestId('product-added-notice')).toContainText('Added 2 to your cart.')
    expect(errors).toEqual([])
  })

  test('sorting by price and battery works together with search and filters (E1.1)', async ({ page }) => {
    const errors = collectConsoleErrors(page)
    await page.goto('/')
    const names = page.getByTestId('product-card').locator('h2')

    await page.getByTestId('home-category-select').selectOption('dien-thoai')
    await page.getByTestId('home-sort-select').selectOption('price-asc')
    await expect(names).toHaveText(['Fairphone 4', 'Google Pixel 6', 'iPhone 13 Pro'])
    await page.getByTestId('home-sort-select').selectOption('price-desc')
    await expect(names).toHaveText(['iPhone 13 Pro', 'Google Pixel 6', 'Fairphone 4'])

    await page.getByTestId('home-category-select').selectOption('all')
    await page.getByTestId('home-sort-select').selectOption('battery-desc')
    await expect(names).toHaveText([
      'iPad 10.2 inch thế hệ 9',
      'MacBook Air M1',
      'iPhone 13 Pro',
      'Samsung Galaxy Tab S8 Ultra',
      'Lenovo ThinkPad T14',
      'Google Pixel 6',
      'Dell XPS 13',
      'Fairphone 4',
      'Sạc USB-C 20 W',
      'AirPods Pro thế hệ 2',
    ])
    await page.getByTestId('home-sort-select').selectOption('battery-asc')
    await expect(names.first()).toHaveText('Fairphone 4')
    await expect(names.nth(8)).toHaveText('Sạc USB-C 20 W')
    await expect(names.nth(9)).toHaveText('AirPods Pro thế hệ 2')

    await page.getByTestId('home-search-input').fill('pro')
    await page.getByTestId('home-sort-select').selectOption('price-desc')
    await expect(names).toHaveText(['iPhone 13 Pro', 'AirPods Pro thế hệ 2'])

    await page.getByTestId('home-clear-button').click()
    await expect(page.getByTestId('home-sort-select')).toHaveValue('featured')
    await expect(page.getByTestId('product-card')).toHaveCount(10)
    expect(errors).toEqual([])
  })

  test('a sold-out device cannot be added to the cart', async ({ page }) => {
    await page.goto('/products/d03')

    await expect(page.getByTestId('product-stock')).toHaveText('Sold out')
    await expect(page.getByTestId('product-add-button')).toBeDisabled()
    await expect(page.getByTestId('product-quantity-input')).toHaveCount(0)
    await expect(page.getByTestId('header-cart-count')).toHaveText('0')
  })

  test('the quantity picker stops at the stock', async ({ page }) => {
    await page.goto('/products/d06')

    await expect(page.getByTestId('product-stock')).toHaveText('2 in stock')
    await page.getByTestId('product-quantity-input').fill('5')
    await expect(page.getByTestId('product-quantity-input')).toHaveValue('2')
    await expect(page.getByRole('button', { name: 'Increase quantity' })).toBeDisabled()
    await page.getByTestId('product-add-button').click()
    await expect(page.getByTestId('header-cart-count')).toHaveText('2')
    await expect(page.getByTestId('product-add-button')).toHaveText('All available units are in your cart')
  })
})
