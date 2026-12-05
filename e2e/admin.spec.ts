import { expect, test } from '@playwright/test'
import { collectConsoleErrors } from './console'

// Runs after the store specs (see projects in playwright.config.ts), on the same E2E database.
// Tests in this file run in order: the add test changes the product count seen by later tests.
test.describe.configure({ mode: 'serial' })

test('the products table shows every product with grade, battery and stock', async ({ page }) => {
  const errors = collectConsoleErrors(page)
  await page.goto('/')
  await page.getByTestId('header-admin-link').click()

  await expect(page).toHaveURL(/\/admin\/products$/)
  await expect(page.getByTestId('admin-product-row')).toHaveCount(10)
  const macbook = page.locator('[data-testid="admin-product-row"][data-product-id="d01"]')
  await expect(macbook).toContainText('MacBook Air M1')
  await expect(macbook.getByTestId('grade-badge')).toContainText('Like new')
  await expect(macbook.getByTestId('admin-product-battery')).toHaveText('92%')
  await expect(macbook.getByTestId('admin-product-stock')).toHaveText('4')
  await expect(page.locator('[data-product-id="d09"]').getByTestId('admin-product-battery')).toHaveText('No battery')
  await expect(page.locator('[data-product-id="d03"]').getByTestId('admin-product-stock')).toContainText('Sold out')
  expect(errors).toEqual([])
})

test('adding a product checks the fields, then the store shows it at once', async ({ page }) => {
  const errors = collectConsoleErrors(page)
  await page.goto('/admin/products/new')

  await page.getByTestId('product-form-save-button').click()
  for (const field of ['name', 'category', 'grade', 'price', 'stock']) {
    await expect(page.getByTestId(`product-form-${field}-error`)).toBeVisible()
  }

  await page.getByTestId('product-form-name-input').fill('Lenovo ThinkPad X1 Carbon')
  await page.getByTestId('product-form-category-input').selectOption('laptop')
  await page.getByTestId('product-form-grade-input').selectOption('A')
  await page.getByTestId('product-form-battery-input').fill('101')
  await page.getByTestId('product-form-price-input').fill('12500000')
  await page.getByTestId('product-form-stock-input').fill('2')
  await page.getByTestId('product-form-description-input').fill('Core i7, 16 GB RAM, 512 GB SSD.')
  await page.getByTestId('product-form-image-input').selectOption('images/thinkpad-t14.jpg')
  await page.getByTestId('product-form-save-button').click()
  await expect(page.getByTestId('product-form-battery-error')).toHaveText('Enter battery health from 0 to 100')

  await page.getByTestId('product-form-battery-input').fill('90')
  await page.getByTestId('product-form-save-button').click()
  await expect(page).toHaveURL(/\/admin\/products$/)
  await expect(page.getByTestId('admin-saved-notice')).toHaveText('Saved Lenovo ThinkPad X1 Carbon.')
  await expect(page.getByTestId('admin-product-row')).toHaveCount(11)

  await page.getByRole('link', { name: 'Store' }).click()
  await expect(page.getByTestId('product-card')).toHaveCount(11)
  const card = page.locator('[data-testid="product-card"][data-product-id="d11"]')
  await expect(card).toContainText('Lenovo ThinkPad X1 Carbon')
  await expect(card.getByTestId('product-card-price')).toHaveText('12.500.000 ₫')
  await expect(card.getByTestId('product-card-battery')).toContainText('90%')
  expect(errors).toEqual([])
})

test('an accessory has no battery field', async ({ page }) => {
  await page.goto('/admin/products/new')

  await page.getByTestId('product-form-category-input').selectOption('phu-kien')

  await expect(page.getByTestId('product-form-battery-input')).toBeDisabled()
})

test('editing grade, battery, price and stock changes the store at once', async ({ page }) => {
  const errors = collectConsoleErrors(page)
  await page.goto('/admin/products')
  await page.locator('[data-product-id="d07"]').getByTestId('admin-product-edit-link').click()

  await expect(page.getByTestId('product-form-name-input')).toHaveValue('iPad 10.2 inch thế hệ 9')
  await page.getByTestId('product-form-grade-input').selectOption('B')
  await page.getByTestId('product-form-battery-input').fill('80')
  await page.getByTestId('product-form-price-input').fill('5500000')
  await page.getByTestId('product-form-stock-input').fill('0')
  await page.getByTestId('product-form-save-button').click()
  await expect(page.getByTestId('admin-saved-notice')).toBeVisible()
  await expect(page.locator('[data-product-id="d07"]').getByTestId('admin-product-stock')).toContainText('Sold out')

  await page.getByRole('link', { name: 'Store' }).click()
  const card = page.locator('[data-testid="product-card"][data-product-id="d07"]')
  await expect(card.getByTestId('grade-badge')).toContainText('Light wear')
  await expect(card.getByTestId('product-card-battery')).toContainText('80%')
  await expect(card.getByTestId('product-card-price')).toHaveText('5.500.000 ₫')
  await expect(card.getByTestId('product-card-sold-out')).toBeVisible()
  expect(errors).toEqual([])
})

test('the orders table lists the newest order first with code, customer, total and status', async ({ page, request }) => {
  const errors = collectConsoleErrors(page)
  const response = await request.post('/api/orders', {
    data: {
      customer: { name: 'Trần Thị Bình', phone: '0912345678', email: 'binh@example.com', address: '45 Nguyễn Huệ, Quận 1' },
      items: [{ product_id: 'd10', quantity: 1 }],
    },
  })
  expect(response.status()).toBe(201)
  const order = await response.json()

  await page.goto('/admin/orders')

  const first = page.getByTestId('admin-order-row').first()
  await expect(first.getByTestId('admin-order-code')).toHaveText(order.code)
  await expect(first.getByTestId('admin-order-customer')).toHaveText('Trần Thị Bình')
  await expect(first.getByTestId('admin-order-total')).toHaveText('2.900.000 ₫')
  await expect(first.getByTestId('status-badge')).toHaveText('New')
  // The orders placed earlier by the store specs come after it, newest first.
  await expect(page.getByTestId('admin-order-customer').filter({ hasText: 'Nguyễn Văn An' })).toHaveCount(1)
  const codes = await page.getByTestId('admin-order-code').allTextContents()
  expect(codes.length).toBeGreaterThanOrEqual(2)
  expect(codes).toEqual([...codes].sort().reverse())
  expect(errors).toEqual([])
})
