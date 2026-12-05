import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { createServer, type Server } from 'node:http'
import type { AddressInfo } from 'node:net'
import express from 'express'
import cors from 'cors'

// Stubbed so a blocked-origin test does not spawn pino's transport worker and
// does not print to the test output, and so the warning itself is assertable.
vi.mock('./logger.js', () => ({
  logger: {
    warn: vi.fn(),
    info: vi.fn(),
    error: vi.fn(),
    fatal: vi.fn(),
    debug: vi.fn(),
  },
}))

const { logger } = await import('./logger.js')
const { isOriginAllowed, createCorsOptions, hasDeployableOrigin } =
  await import('./cors.js')

const ALLOWED = [
  'https://hagid.app',
  'https://www.hagid.app',
  'https://lifeos.botandev.com',
]

beforeEach(() => {
  vi.resetAllMocks()
})

describe('isOriginAllowed', () => {
  it('allows an origin that is on the list', () => {
    expect(isOriginAllowed('https://hagid.app', ALLOWED)).toBe(true)
  })

  it('allows every entry on a multi-origin list, not just the first', () => {
    for (const origin of ALLOWED) {
      expect(isOriginAllowed(origin, ALLOWED)).toBe(true)
    }
  })

  it('allows a request that sends no Origin at all', () => {
    // curl, container health checks and same-origin navigations omit the header.
    expect(isOriginAllowed(undefined, ALLOWED)).toBe(true)
  })

  it('rejects an origin that is not on the list', () => {
    expect(isOriginAllowed('https://evil.example', ALLOWED)).toBe(false)
  })

  it('rejects a scheme mismatch', () => {
    expect(isOriginAllowed('http://hagid.app', ALLOWED)).toBe(false)
  })

  it('rejects an unlisted subdomain', () => {
    expect(isOriginAllowed('https://api.hagid.app', ALLOWED)).toBe(false)
  })

  it('rejects a lookalike that merely contains an allowed origin', () => {
    // Guards against a future substring match: endsWith/includes would pass these.
    expect(isOriginAllowed('https://hagid.app.evil.example', ALLOWED)).toBe(false)
    expect(isOriginAllowed('https://nothagid.app', ALLOWED)).toBe(false)
  })

  it('rejects an origin with a port the list does not carry', () => {
    expect(isOriginAllowed('https://hagid.app:8443', ALLOWED)).toBe(false)
  })

  it('rejects everything when the allowlist is empty', () => {
    expect(isOriginAllowed('https://hagid.app', [])).toBe(false)
  })
})

/**
 * Guards the boot-time check in app.ts. This is the exact condition that was
 * silently true in production: CORS_ORIGIN unset, so the allowlist held nothing
 * but the Vite dev default and no browser on the real domain could be answered.
 */
describe('hasDeployableOrigin', () => {
  it('is false for the unset default, which is the production misconfiguration', () => {
    expect(hasDeployableOrigin(['http://localhost:5173'])).toBe(false)
  })

  it('is false for a loopback IP written out', () => {
    expect(hasDeployableOrigin(['http://127.0.0.1:5173'])).toBe(false)
  })

  it('is false for an empty allowlist', () => {
    expect(hasDeployableOrigin([])).toBe(false)
  })

  it('is true for a real domain', () => {
    expect(hasDeployableOrigin(['https://hagid.app'])).toBe(true)
  })

  it('allows a dev origin alongside a real one, which is a deliberate setup', () => {
    expect(hasDeployableOrigin(['https://hagid.app', 'http://localhost:5173'])).toBe(true)
  })
})

describe('createCorsOptions', () => {
  it('logs the origin and the allowlist when it blocks a request', () => {
    const options = createCorsOptions(ALLOWED)
    const callback = vi.fn()

    // `origin` is a function on these options; narrow it for the call.
    const originFn = options.origin as (
      origin: string | undefined,
      cb: (err: Error | null, allow?: boolean) => void,
    ) => void
    originFn('https://evil.example', callback)

    expect(callback).toHaveBeenCalledWith(null, false)
    expect(logger.warn).toHaveBeenCalledWith(
      { origin: 'https://evil.example', allowed: ALLOWED },
      'Blocked CORS origin',
    )
  })

  it('never passes an error to the callback, so a mismatch cannot become a 500', () => {
    const options = createCorsOptions(ALLOWED)
    const callback = vi.fn()
    const originFn = options.origin as (
      origin: string | undefined,
      cb: (err: Error | null, allow?: boolean) => void,
    ) => void

    originFn('https://evil.example', callback)

    expect(callback.mock.calls[0]?.[0]).toBeNull()
  })

  it('asks the cors package for credentialed responses', () => {
    expect(createCorsOptions(ALLOWED).credentials).toBe(true)
  })
})

/**
 * The checks above cover the decision. These drive a real HTTP server through
 * the real cors middleware, because what actually broke in production was the
 * response headers, not the predicate.
 */
describe('CORS over a real HTTP server', () => {
  let server: Server
  let baseUrl: string

  beforeEach(async () => {
    const api = express()
    api.use(cors(createCorsOptions(ALLOWED)))
    api.get('/v1/auth/me', (_req, res) => {
      res.json({ ok: true })
    })

    server = createServer(api)
    await new Promise<void>((resolve) => {
      server.listen(0, '127.0.0.1', resolve)
    })
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`
  })

  afterEach(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close((err) => (err ? reject(err) : resolve()))
    })
  })

  async function preflight(origin: string) {
    return fetch(`${baseUrl}/v1/auth/me`, {
      method: 'OPTIONS',
      headers: {
        Origin: origin,
        'Access-Control-Request-Method': 'GET',
      },
    })
  }

  it('echoes the exact origin on a preflight from an allowed origin', async () => {
    const res = await preflight('https://hagid.app')

    expect(res.headers.get('access-control-allow-origin')).toBe('https://hagid.app')
    expect(res.headers.get('access-control-allow-credentials')).toBe('true')
  })

  it('echoes a second allowed origin, which a single-string config could not', async () => {
    // This is the regression the fix exists for: CORS_ORIGIN used to be one string.
    const res = await preflight('https://lifeos.botandev.com')

    expect(res.headers.get('access-control-allow-origin')).toBe(
      'https://lifeos.botandev.com',
    )
  })

  it('never answers with a wildcard, which credentials would make the browser reject', async () => {
    const res = await preflight('https://hagid.app')

    expect(res.headers.get('access-control-allow-origin')).not.toBe('*')
  })

  it('sends no allow-origin header for a disallowed origin', async () => {
    const res = await preflight('https://evil.example')

    expect(res.headers.get('access-control-allow-origin')).toBeNull()
  })

  it('does not turn a disallowed origin into a 5xx', async () => {
    const res = await preflight('https://evil.example')

    expect(res.status).toBeLessThan(500)
  })

  it('sets the header on the actual request, not only the preflight', async () => {
    const res = await fetch(`${baseUrl}/v1/auth/me`, {
      headers: { Origin: 'https://hagid.app' },
    })

    expect(res.status).toBe(200)
    expect(res.headers.get('access-control-allow-origin')).toBe('https://hagid.app')
    await expect(res.json()).resolves.toEqual({ ok: true })
  })

  it('serves a request that sends no Origin, so health checks keep working', async () => {
    const res = await fetch(`${baseUrl}/v1/auth/me`)

    expect(res.status).toBe(200)
  })
})

describe('CORS_ORIGIN parsing', () => {
  const original = process.env.CORS_ORIGIN

  afterEach(() => {
    if (original === undefined) {
      delete process.env.CORS_ORIGIN
    } else {
      process.env.CORS_ORIGIN = original
    }
    vi.resetModules()
  })

  async function parse(value: string): Promise<string[]> {
    process.env.CORS_ORIGIN = value
    vi.resetModules()
    const { corsOrigins } = await import('./env.js')
    return [...corsOrigins]
  }

  it('reads a single origin', async () => {
    await expect(parse('https://hagid.app')).resolves.toEqual(['https://hagid.app'])
  })

  it('splits a comma-separated list', async () => {
    await expect(parse('https://hagid.app,https://lifeos.botandev.com')).resolves.toEqual(
      ['https://hagid.app', 'https://lifeos.botandev.com'],
    )
  })

  it('tolerates spaces around the commas', async () => {
    await expect(parse(' https://hagid.app , https://www.hagid.app ')).resolves.toEqual([
      'https://hagid.app',
      'https://www.hagid.app',
    ])
  })

  it('strips a trailing slash, which never matches an Origin header', async () => {
    await expect(parse('https://hagid.app/')).resolves.toEqual(['https://hagid.app'])
  })

  it('drops empty entries from a trailing or doubled comma', async () => {
    await expect(parse('https://hagid.app,,')).resolves.toEqual(['https://hagid.app'])
  })

  it('falls back to the Vite dev origin when the variable is unset', async () => {
    delete process.env.CORS_ORIGIN
    vi.resetModules()
    const { corsOrigins } = await import('./env.js')

    expect([...corsOrigins]).toEqual(['http://localhost:5173'])
  })
})
