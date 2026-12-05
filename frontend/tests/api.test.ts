import { describe, expect, it } from 'vitest'
import { ApiError, imageUrl, toApiError } from '../src/api'

describe('toApiError', () => {
  it('reads the message and the field messages from the API error body', () => {
    const error = toApiError(422, {
      detail: { message: 'Check the highlighted fields.', fields: { name: 'Enter your name' } },
    })

    expect(error).toBeInstanceOf(ApiError)
    expect(error.status).toBe(422)
    expect(error.message).toBe('Check the highlighted fields.')
    expect(error.fields).toEqual({ name: 'Enter your name' })
  })

  it('accepts a plain string detail', () => {
    expect(toApiError(404, { detail: 'Not Found' }).message).toBe('Not Found')
  })

  it('falls back to a general message when the body is not JSON', () => {
    const error = toApiError(500, null)

    expect(error.message).toBe('Something went wrong. Please try again.')
    expect(error.fields).toEqual({})
  })
})

describe('imageUrl', () => {
  it('turns a seed image path into the URL served by the backend', () => {
    expect(imageUrl('images/pixel-6.jpg')).toBe('/images/pixel-6.jpg')
  })

  it('returns null for a product without a photo', () => {
    expect(imageUrl(null)).toBeNull()
  })
})
