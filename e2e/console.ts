import type { Page } from '@playwright/test'

// Fonts may come from Google Fonts (docs/requirements.md); a failed font download is not an app error.
const ALLOWED_HOSTS = ['fonts.googleapis.com', 'fonts.gstatic.com']

/** Collects console errors and uncaught page errors raised by the app while a test runs. */
export function collectConsoleErrors(page: Page): string[] {
  const errors: string[] = []
  page.on('console', (message) => {
    if (message.type() !== 'error') return
    const url = message.location().url ?? ''
    if (ALLOWED_HOSTS.some((host) => url.includes(host))) return
    errors.push(message.text())
  })
  page.on('pageerror', (error) => errors.push(error.message))
  return errors
}
