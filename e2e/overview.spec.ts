import { expect, test, type APIRequestContext } from '@playwright/test'
import { collectConsoleErrors } from './console'

// Extra E3.1. Runs in the `admin` project on the shared E2E database, so every check is relative
// to the overview read at the start of the test.

interface Overview {
  revenue: number
  order_count: number
  low_stock: { id: string; stock: number }[]
}

const vnd = (amount: number) => `${new Intl.NumberFormat('vi-VN').format(amount)}\u00a0₫`

async function readOverview(request: APIRequestContext): Promise<Overview> {
  const response = await request.get('/api/admin/overview')
  expect(response.status()).toBe(200)
  return response.json()
}

test('the overview follows a new order and its cancellation (E3.1)', async ({ page, request }) => {
  const errors = collectConsoleErrors(page)
  const start = await readOverview(request)
  // Any device above the threshold; earlier specs change some stock levels.
  const products = (await (await request.get('/api/products')).json()) as { id: string; stock: number }[]
  const device = products.find((product) => product.stock > 3)!
  const before = device.stock

  await page.goto('/admin/overview')
  await expect(page.getByTestId('overview-revenue')).toHaveText(vnd(start.revenue))
  await expect(page.getByTestId('overview-order-count')).toHaveText(String(start.order_count))
  await expect(page.getByTestId('overview-low-stock-row')).toHaveCount(start.low_stock.length)
  await expect(page.locator('[data-testid="overview-low-stock-row"][data-product-id="d03"]')).toContainText('Sold out')

  // Leaves the device at 3 in stock: exactly the threshold.
  const response = await request.post('/api/orders', {
    data: {
      customer: { name: 'Đặng Văn Hùng', phone: '0955000333', email: 'hung@example.com', address: '8 Pasteur, Quận 3' },
      items: [{ product_id: device.id, quantity: before - 3 }],
    },
  })
  expect(response.status()).toBe(201)
  const order = (await response.json()) as { code: string; total: number }

  await page.getByRole('link', { name: 'Orders' }).click()
  await page.getByRole('link', { name: 'Overview' }).click()
  await expect(page.getByTestId('overview-revenue')).toHaveText(vnd(start.revenue + order.total))
  await expect(page.getByTestId('overview-order-count')).toHaveText(String(start.order_count + 1))
  await expect(page.locator(`[data-testid="overview-low-stock-row"][data-product-id="${device.id}"]`).getByTestId('overview-low-stock-stock')).toHaveText('3')

  await page.getByRole('link', { name: 'Orders' }).click()
  const row = page.locator(`[data-testid="admin-order-row"][data-order-code="${order.code}"]`)
  await row.getByTestId('admin-order-status-cancelled').click()
  await row.getByTestId('admin-order-confirm-cancel').click()
  await expect(row.getByTestId('status-badge')).toHaveText('Cancelled')

  await page.getByRole('link', { name: 'Overview' }).click()
  await expect(page.getByTestId('overview-revenue')).toHaveText(vnd(start.revenue))
  await expect(page.getByTestId('overview-order-count')).toHaveText(String(start.order_count + 1))
  await expect(page.locator(`[data-testid="overview-low-stock-row"][data-product-id="${device.id}"]`)).toHaveCount(0)
  expect(errors).toEqual([])
})
