import type { CustomerInput } from './api'

// The same rules as backend/app/rules.py clean_customer (R-ORD-1, R-ORD-7, R-ORD-8).
// [0-9] rather than \d keeps the phone to ASCII digits.
const PHONE_PATTERN = /^0[0-9]{9}$/
const EMAIL_PATTERN = /^[^@\s]+@[^@\s.]+(\.[^@\s.]+)+$/

const EMPTY: Record<keyof CustomerInput, string> = {
  name: 'Enter your name',
  phone: 'Enter your phone number',
  email: 'Enter your email',
  address: 'Enter your address',
}

/** The message for one checkout field, or null when the value is fine. Values are trimmed first. */
export function customerFieldError(field: keyof CustomerInput, value: string): string | null {
  const trimmed = value.trim()
  if (trimmed === '') return EMPTY[field]
  if (field === 'phone' && !PHONE_PATTERN.test(trimmed)) return 'Enter a 10-digit phone number starting with 0'
  if (field === 'email' && !EMAIL_PATTERN.test(trimmed)) return 'Enter an email like name@domain.com'
  return null
}

/** Extra E2.3, same as backend normalize_phone: drops spaces, dots and hyphens; null unless a valid phone remains. */
export function normalizePhone(value: string): string | null {
  const cleaned = value.replace(/[\s.-]/g, '')
  return PHONE_PATTERN.test(cleaned) ? cleaned : null
}
