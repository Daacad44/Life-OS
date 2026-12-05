import type { CorsOptions } from 'cors'

import { corsOrigins } from './env.js'
import { logger } from './logger.js'

/**
 * Whether an Origin may make credentialed browser requests to this API.
 *
 * A missing Origin is always allowed: same-origin navigations, curl, container
 * health checks and server-to-server calls omit the header entirely, and CORS
 * does not apply to any of them.
 *
 * Matching is exact, which is what the Fetch spec compares — scheme, host and
 * port must all agree. "https://hagid.app" therefore does not match
 * "http://hagid.app" or "https://www.hagid.app"; each one it should answer has
 * to be listed in CORS_ORIGIN.
 */
export function isOriginAllowed(
  origin: string | undefined,
  allowed: readonly string[] = corsOrigins,
): boolean {
  if (!origin) return true
  return allowed.includes(origin)
}

/**
 * Whether the allowlist holds an origin a deployed browser could actually send.
 *
 * CORS_ORIGIN falls back to the Vite dev server, so an allowlist made up only of
 * loopback origins means the variable was never set for this environment. In
 * production that is fatal in practice — every browser request from the real
 * domain is answered without the CORS headers — but silent from the outside,
 * which is why it is checked explicitly at boot.
 *
 * A loopback origin listed *alongside* a real one is deliberate and allowed:
 * that is how a local frontend is pointed at a deployed API.
 */
export function hasDeployableOrigin(allowed: readonly string[] = corsOrigins): boolean {
  return allowed.some(
    (origin) => !origin.includes('localhost') && !origin.includes('127.0.0.1'),
  )
}

/**
 * CORS options for the API.
 *
 * `credentials: true` is required because the session rides on a cookie, and it
 * rules out the `*` wildcard — the response has to name one specific origin. So
 * each request's Origin is checked against the allowlist here instead of being
 * handed to the cors package as a fixed string.
 *
 * @param allowed Defaults to the parsed CORS_ORIGIN allowlist; tests pass their own.
 */
export function createCorsOptions(allowed: readonly string[] = corsOrigins): CorsOptions {
  return {
    origin(origin, callback) {
      if (isOriginAllowed(origin, allowed)) {
        return callback(null, true)
      }
      // Answer without the CORS headers rather than throwing. The browser blocks
      // the response either way, but throwing surfaces as a 500 that reads like a
      // server fault instead of the configuration mismatch it actually is.
      logger.warn({ origin, allowed }, 'Blocked CORS origin')
      return callback(null, false)
    },
    credentials: true,
  }
}
