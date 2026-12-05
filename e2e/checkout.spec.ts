import { expect, test } from '@playwright/test'
import { collectConsoleErrors } from './console'

// Runs against the E2E database, reset when the test servers start (see playwright.config.ts).
// It buys the ThinkPad (d02), which no other spec checks, so the specs do not depend on their order.
// The cart lives in memory, so the tests move between pages with links, not with page.goto.
test('a customer buys end to end: add to cart, change the quantity, place the order, stock goes down', async ({ page }) => {
  const errors = collectConsoleErrors(page)

  // Product page: Lenovo ThinkPad T14 has 6 in stock in the sample data.
  await page.goto('/products/d02')
  await expect(page.getByTestId('product-stock')).toHaveText('6 in stock')
  await page.getByTestId('product-add-button').click()
  await expect(page.getByTestId('header-cart-count')).toHaveText('1')

  // Cart: raise the quantity to 2; prices and totals come from the backend.
  await page.getByTestId('header-cart-link').click()
  await expect(page).toHaveURL(/\/cart$/)
  await expect(page.getByTestId('cart-line')).toHaveCount(1)
  await page.getByRole('button', { name: 'Increase quantity of Lenovo ThinkPad T14' }).click()
  await expect(page.getByTestId('header-cart-count')).toHaveText('2')
  await expect(page.getByTestId('cart-subtotal')).toHaveText('17.800.000 ₫')
  await expect(page.getByTestId('cart-shipping')).toHaveText('0 ₫')
  await expect(page.getByTestId('cart-total')).toHaveText('17.800.000 ₫')

  // Checkout: empty fields are refused with an error next to each field, and no order is created.
  await page.getByTestId('cart-checkout-button').click()
  await expect(page).toHaveURL(/\/checkout$/)
  await page.getByTestId('checkout-submit-button').click()
  for (const field of ['name', 'phone', 'email', 'address']) {
    await expect(page.getByTestId(`checkout-${field}-error`)).toBeVisible()
  }
  await expect(page).toHaveURL(/\/checkout$/)

  // Extra E1.3: an invalid phone and email are refused with a message under each field.
  await page.getByTestId('checkout-name-input').fill('Nguyễn Văn An')
  await page.getByTestId('checkout-phone-input').fill('090123456')
  await page.getByTestId('checkout-email-input').fill('an@example')
  await page.getByTestId('checkout-address-input').fill('12 Lê Lợi, Quận 1, TP.HCM')
  await page.getByTestId('checkout-submit-button').click()
  await expect(page.getByTestId('checkout-phone-error')).toHaveText('Enter a 10-digit phone number starting with 0')
  await expect(page.getByTestId('checkout-email-error')).toHaveText('Enter an email like name@domain.com')
  await expect(page.getByTestId('checkout-name-error')).toHaveCount(0)
  await expect(page).toHaveURL(/\/checkout$/)

  await page.getByTestId('checkout-phone-input').fill('0901234567')
  await page.getByTestId('checkout-email-input').fill('an@example.com')
  await page.getByTestId('checkout-submit-button').click()

  // Confirmation: order code and total.
  await expect(page).toHaveURL(/\/orders\/TO-\d{6}$/)
  await expect(page.getByTestId('confirmation-order-code')).toHaveText(/^TO-\d{6}$/)
  await expect(page.getByTestId('confirmation-total')).toHaveText('17.800.000 ₫')
  await expect(page.getByTestId('header-cart-count')).toHaveText('0')

  // Stock went down by 2.
  await page.goto('/products/d02')
  await expect(page.getByTestId('product-stock')).toHaveText('4 in stock')
  expect(errors).toEqual([])
})

test('shipping is added below 500.000 ₫ and a line can be removed', async ({ page }) => {
  await page.goto('/products/d09')
  await page.getByTestId('product-add-button').click()
  await page.getByTestId('header-cart-link').click()

  await expect(page.getByTestId('cart-subtotal')).toHaveText('190.000 ₫')
  await expect(page.getByTestId('cart-shipping')).toHaveText('30.000 ₫')
  await expect(page.getByTestId('cart-total')).toHaveText('220.000 ₫')

  await page.getByTestId('cart-line-remove-button').click()
  await expect(page.getByText('Your cart is empty')).toBeVisible()
  await expect(page.getByTestId('header-cart-count')).toHaveText('0')
})

test('a direct API order with an invalid phone or email is refused and changes nothing (E1.3)', async ({ request }) => {
  const before = (await (await request.get('/api/products/d06')).json()) as { stock: number }

  const response = await request.post('/api/orders', {
    data: {
      customer: { name: 'Test', phone: '+84901234567', email: 'buyer@', address: '1 Lê Lợi' },
      items: [{ product_id: 'd06', quantity: 1 }],
    },
  })

  expect(response.status()).toBe(422)
  expect((await response.json()).detail.fields).toEqual({
    phone: 'Enter a 10-digit phone number starting with 0',
    email: 'Enter an email like name@domain.com',
  })
  const after = (await (await request.get('/api/products/d06')).json()) as { stock: number }
  expect(after.stock).toBe(before.stock)
})
