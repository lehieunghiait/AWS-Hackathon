import { describe, expect, it } from 'vitest'
import { formatVnd } from '../src/money'

describe('formatVnd', () => {
  it('formats VND with dots and the ₫ symbol, like 190.000 ₫', () => {
    expect(formatVnd(190000)).toBe('190.000\u00a0₫')
  })

  it('formats millions', () => {
    expect(formatVnd(14900000)).toBe('14.900.000\u00a0₫')
  })

  it('formats zero, used for free shipping', () => {
    expect(formatVnd(0)).toBe('0\u00a0₫')
  })
})
