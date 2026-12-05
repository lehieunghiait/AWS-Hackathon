import { describe, expect, it } from 'vitest'
import { customerFieldError, normalizePhone } from '../src/customerRules'

const PHONE = 'Enter a 10-digit phone number starting with 0'
const EMAIL = 'Enter an email like name@domain.com'

describe('customerFieldError (same rules as the backend)', () => {
  it('accepts 10 ASCII digits starting with 0 (AC-E3-1)', () => {
    for (const phone of ['0901234567', '0123456789', ' 0987654321 ']) expect(customerFieldError('phone', phone)).toBeNull()
  })

  it('refuses every other phone (AC-E3-2)', () => {
    for (const phone of ['9012345678', '090123456', '09012345678', '09012abc67', '+84901234567', '090 123 4567', '0９01234567']) {
      expect(customerFieldError('phone', phone)).toBe(PHONE)
    }
  })

  it('accepts emails like name@domain.com (AC-E3-1)', () => {
    for (const email of ['buyer@example.com', 'first.last+shop@mail.example.vn', 'a@b.co']) expect(customerFieldError('email', email)).toBeNull()
  })

  it('refuses malformed emails (AC-E3-3)', () => {
    for (const email of ['buyer', 'buyer@', '@example.com', 'buyer@example', 'buyer@.com', 'buy er@example.com', 'a@b@example.com']) {
      expect(customerFieldError('email', email)).toBe(EMAIL)
    }
  })

  it('normalizes a phone for the order lookup the same way as the backend (E2.3)', () => {
    for (const typed of ['0901234567', ' 0901234567 ', '090 123 4567', '090-123-4567', '090.123.4567']) {
      expect(normalizePhone(typed)).toBe('0901234567')
    }
    for (const typed of ['', 'abc', '090123456', '+84901234567', '0９01234567']) expect(normalizePhone(typed)).toBeNull()
  })

  it('keeps all four fields required with their own messages', () => {
    expect(customerFieldError('name', '  ')).toBe('Enter your name')
    expect(customerFieldError('phone', '')).toBe('Enter your phone number')
    expect(customerFieldError('email', '')).toBe('Enter your email')
    expect(customerFieldError('address', '')).toBe('Enter your address')
    expect(customerFieldError('address', '12 Lê Lợi')).toBeNull()
  })
})
