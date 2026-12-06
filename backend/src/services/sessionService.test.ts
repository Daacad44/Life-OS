import { describe, it, expect, vi } from 'vitest'
import type { Request } from 'express'

// Importing the service pulls in the Redis client, which would otherwise open a
// real connection the moment this file loads.
vi.mock('../config/redis.js', () => ({
  redis: { set: vi.fn(), get: vi.fn(), del: vi.fn() },
}))

const { readSessionToken, isNativeClient, SESSION_COOKIE_NAME } =
  await import('./sessionService.js')

function req(headers: Record<string, string | undefined>): Request {
  return { headers } as unknown as Request
}

describe('readSessionToken', () => {
  it('reads the token from the session cookie, which is how the browser sends it', () => {
    expect(readSessionToken(req({ cookie: `${SESSION_COOKIE_NAME}=abc123` }))).toBe(
      'abc123',
    )
  })

  it('reads the token from an Authorization bearer header, which is how iOS and Android send it', () => {
    expect(readSessionToken(req({ authorization: 'Bearer abc123' }))).toBe('abc123')
  })

  it('prefers the bearer header when both are present', () => {
    const token = readSessionToken(
      req({
        authorization: 'Bearer from-header',
        cookie: `${SESSION_COOKIE_NAME}=from-cookie`,
      }),
    )

    expect(token).toBe('from-header')
  })

  it('trims surrounding whitespace from the bearer value', () => {
    expect(readSessionToken(req({ authorization: 'Bearer   abc123  ' }))).toBe('abc123')
  })

  it('returns undefined for an empty bearer value rather than an empty-string token', () => {
    // An empty string would look like a token to the caller and reach Redis.
    expect(readSessionToken(req({ authorization: 'Bearer ' }))).toBeUndefined()
  })

  it('ignores a non-bearer Authorization scheme', () => {
    expect(readSessionToken(req({ authorization: 'Basic abc123' }))).toBeUndefined()
  })

  it('is case-sensitive about the Bearer prefix, as the HTTP spec writes it', () => {
    expect(readSessionToken(req({ authorization: 'bearer abc123' }))).toBeUndefined()
  })

  it('returns undefined when the request carries neither', () => {
    expect(readSessionToken(req({}))).toBeUndefined()
  })

  it('returns undefined when the cookie header holds other cookies only', () => {
    expect(readSessionToken(req({ cookie: 'theme=dark; locale=so' }))).toBeUndefined()
  })
})

describe('isNativeClient', () => {
  it('is true when the Expo app identifies itself', () => {
    expect(isNativeClient(req({ 'x-client': 'native' }))).toBe(true)
  })

  it('is false for a browser, which sends no such header', () => {
    // This is what keeps the web session token out of the response body.
    expect(isNativeClient(req({}))).toBe(false)
  })

  it('is false for any other value', () => {
    expect(isNativeClient(req({ 'x-client': 'web' }))).toBe(false)
  })
})
