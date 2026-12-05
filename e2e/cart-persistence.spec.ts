import { expect, test, type Page } from '@playwright/test'
import { collectConsoleErrors } from './console'

// Extra E1.2: the cart is kept in localStorage (product ids and quantities only) across a refresh.
// Runs in the `store` project on the shared E2E database; the only order it places buys AirPods (d10),
// whose stock no other spec checks.
const KEY = 'take-ownership-cart-v1'

async function storeBeforeLoad(page: Page, value: string) {
  await page.addInitScript(([key, stored]) => window.localStorage.setItem(key, stored), [KEY, value])
}

test('the cart and the header count survive a refresh, with prices from the backend (AC-E2-1)', async ({ page }) => {
  const errors = collectConsoleErrors(page)
  await page.goto('/products/d05')
  await page.getByRole('button', { name: 'Increase quantity' }).click()
  await page.getByTestId('product-add-button').click()
  await expect(page.getByTestId('header-cart-count')).toHaveText('2')
  expect(await page.evaluate((key) => window.localStorage.getItem(key), KEY)).toBe('[{"product_id":"d05","quantity":2}]')

  await page.reload()
  await expect(page.getByTestId('header-cart-count')).toHaveText('2')

  await page.getByTestId('header-cart-link').click()
  await expect(page.getByTestId('cart-line-name')).toHaveText('Google Pixel 6')
  await expect(page.getByTestId('cart-line-quantity-input')).toHaveValue('2')
  await expect(page.getByTestId('cart-subtotal')).toHaveText('9.800.000 ₫')
  await expect(page.getByTestId('cart-total')).toHaveText('9.800.000 ₫')

  await page.reload()
  await expect(page.getByTestId('cart-line-name')).toHaveText('Google Pixel 6')
  expect(errors).toEqual([])
})

test('a corrupted stored cart loads as an empty cart without console errors (AC-E2-2)', async ({ page }) => {
  const errors = collectConsoleErrors(page)
  await storeBeforeLoad(page, '{not json')

  await page.goto('/')

  await expect(page.getByTestId('product-card')).toHaveCount(10)
  await expect(page.getByTestId('header-cart-count')).toHaveText('0')
  expect(await page.evaluate((key) => window.localStorage.getItem(key), KEY)).toBeNull()
  expect(errors).toEqual([])
})

test('stored lines for a missing product or above the stock cannot be ordered until fixed (AC-E2-3)', async ({ page }) => {
  const errors = collectConsoleErrors(page)
  await storeBeforeLoad(page, JSON.stringify([{ product_id: 'd04', quantity: 5 }, { product_id: 'd99', quantity: 1 }, { product_id: 'd01', quantity: 0 }]))

  await page.goto('/cart')

  await expect(page.getByTestId('header-cart-count')).toHaveText('6')
  const iphone = page.locator('[data-testid="cart-line"][data-product-id="d04"]')
  const missing = page.locator('[data-testid="cart-line"][data-product-id="d99"]')
  await expect(iphone.getByTestId('cart-line-name')).toHaveText('iPhone 13 Pro')
  await expect(iphone.getByRole('alert')).toHaveText('Only 3 left. Lower the quantity to continue.')
  await expect(missing.getByTestId('cart-line-name')).toHaveText('Device no longer available')
  await expect(missing.getByRole('alert')).toHaveText('This device is no longer available. Remove it to continue.')
  await expect(page.getByTestId('cart-checkout-button')).toBeDisabled()

  await missing.getByTestId('cart-line-remove-button').click()
  await expect(page.getByTestId('cart-checkout-button')).toBeDisabled()
  await page.getByRole('button', { name: 'Decrease quantity of iPhone 13 Pro' }).click()
  await expect(iphone.getByTestId('cart-line-quantity-input')).toHaveValue('3')
  await expect(page.getByTestId('cart-checkout-button')).toBeEnabled()
  await expect(page.getByTestId('header-cart-count')).toHaveText('3')
  expect(errors).toEqual([])
})

test('after an order the cart stays empty after a refresh and no second order is made (AC-E2-4)', async ({ page, request }) => {
  const errors = collectConsoleErrors(page)
  await page.goto('/products/d10')
  await page.getByTestId('product-add-button').click()
  await page.getByTestId('header-cart-link').click()
  await page.getByTestId('cart-checkout-button').click()
  await page.getByTestId('checkout-name-input').fill('Phạm Minh Đức')
  await page.getByTestId('checkout-phone-input').fill('0938123456')
  await page.getByTestId('checkout-email-input').fill('duc@example.com')
  await page.getByTestId('checkout-address-input').fill('20 Pasteur, Quận 3, TP.HCM')
  await page.getByTestId('checkout-submit-button').click()
  await expect(page.getByTestId('confirmation-order-code')).toHaveText(/^TO-\d{6}$/)

  await page.reload()
  await expect(page.getByTestId('confirmation-order-code')).toHaveText(/^TO-\d{6}$/)
  await expect(page.getByTestId('header-cart-count')).toHaveText('0')
  expect(await page.evaluate((key) => window.localStorage.getItem(key), KEY)).toBeNull()

  const orders = (await (await request.get('/api/orders')).json()) as { customer_name: string }[]
  expect(orders.filter((order) => order.customer_name === 'Phạm Minh Đức')).toHaveLength(1)
  expect(errors).toEqual([])
})
