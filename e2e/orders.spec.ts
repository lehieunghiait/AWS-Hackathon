import { expect, test, type APIRequestContext } from '@playwright/test'
import { collectConsoleErrors } from './console'

// Extras E2. Runs in the `admin` project (after the store specs) on the shared E2E database.
// Orders are placed through the API with phone numbers no other spec uses.

async function placeOrder(request: APIRequestContext, phone: string, name: string, productId: string, quantity: number) {
  const response = await request.post('/api/orders', {
    data: {
      customer: { name, phone, email: 'customer@example.com', address: '5 Lý Tự Trọng, Quận 1' },
      items: [{ product_id: productId, quantity }],
    },
  })
  expect(response.status()).toBe(201)
  return (await response.json()) as { code: string }
}

async function stock(request: APIRequestContext, productId: string): Promise<number> {
  return (await (await request.get(`/api/products/${productId}`)).json()).stock
}

test('the owner ships and then cancels an order; its stock comes back exactly once (E2.1, E2.2)', async ({ page, request }) => {
  const errors = collectConsoleErrors(page)
  const before = await stock(request, 'd05')
  const order = await placeOrder(request, '0977000111', 'Hoàng Thị Mai', 'd05', 2)
  expect(await stock(request, 'd05')).toBe(before - 2)

  await page.goto('/admin/orders')
  const row = page.locator(`[data-testid="admin-order-row"][data-order-code="${order.code}"]`)
  await expect(row.getByTestId('status-badge')).toHaveText('New')
  await expect(row.getByTestId('admin-order-status-completed')).toHaveCount(0)

  await row.getByTestId('admin-order-status-shipping').click()
  await expect(row.getByTestId('status-badge')).toHaveText('Shipping')

  await row.getByTestId('admin-order-status-cancelled').click()
  await row.getByTestId('admin-order-keep').click()
  await expect(row.getByTestId('status-badge')).toHaveText('Shipping')
  expect(await stock(request, 'd05')).toBe(before - 2)

  await row.getByTestId('admin-order-status-cancelled').click()
  await row.getByTestId('admin-order-confirm-cancel').click()
  await expect(row.getByTestId('status-badge')).toHaveText('Cancelled')
  await expect(row.getByText('Final')).toBeVisible()
  expect(await stock(request, 'd05')).toBe(before)

  const again = await request.patch(`/api/orders/${order.code}/status`, { data: { status: 'Cancelled' } })
  expect(again.status()).toBe(409)
  expect(await stock(request, 'd05')).toBe(before)

  await page.reload()
  await expect(row.getByTestId('status-badge')).toHaveText('Cancelled')
  await page.goto('/products/d05')
  await expect(page.getByTestId('product-stock')).toHaveText(`${before} in stock`)
  expect(errors).toEqual([])
})

test('a customer looks up orders by phone number and sees only those orders (E2.3)', async ({ page, request }) => {
  const errors = collectConsoleErrors(page)
  const older = await placeOrder(request, '0966000222', 'Võ Thị Lan', 'd09', 1)
  const newer = await placeOrder(request, '0966000222', 'Võ Thị Lan', 'd09', 3)
  await placeOrder(request, '0955000333', 'Đặng Văn Hùng', 'd09', 1)

  await page.goto('/')
  await page.getByTestId('header-lookup-link').click()
  await expect(page).toHaveURL(/\/order-lookup$/)

  await page.getByTestId('lookup-submit-button').click()
  await expect(page.getByTestId('lookup-phone-error')).toHaveText('Enter your phone number')
  await page.getByTestId('lookup-phone-input').fill('12345')
  await page.getByTestId('lookup-submit-button').click()
  await expect(page.getByTestId('lookup-phone-error')).toHaveText('Enter a 10-digit phone number starting with 0')

  await page.getByTestId('lookup-phone-input').fill('096 600 0222')
  await page.getByTestId('lookup-submit-button').click()
  await expect(page.getByTestId('lookup-order-code')).toHaveText([newer.code, older.code])
  await expect(page.getByTestId('lookup-result-row').first().getByTestId('status-badge')).toHaveText('New')
  await expect(page.getByText('Võ Thị Lan')).toHaveCount(0)
  await expect(page.getByText('Đặng Văn Hùng')).toHaveCount(0)

  await page.getByTestId('lookup-phone-input').fill('0944000999')
  await page.getByTestId('lookup-submit-button').click()
  await expect(page.getByTestId('lookup-empty')).toContainText('No orders found for 0944000999.')
  expect(errors).toEqual([])
})
