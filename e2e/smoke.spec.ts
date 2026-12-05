import { expect, test } from '@playwright/test'
import { collectConsoleErrors } from './console'

test('the store lists the 10 sample devices from the API without console errors', async ({ page }) => {
  const errors = collectConsoleErrors(page)

  await page.goto('/')

  await expect(page.getByTestId('product-card')).toHaveCount(10)
  await expect(page.getByText('MacBook Air M1')).toBeVisible()
  expect(errors).toEqual([])
})
