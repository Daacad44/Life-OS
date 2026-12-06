import { randomBytes } from 'node:crypto'
import { serialize, parse } from 'cookie'
import type { Request, Response } from 'express'
import { redis } from '../config/redis.js'
import { env } from '../config/env.js'

export const SESSION_COOKIE_NAME = 'life_os_session'
const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60 // 7 days

function sessionKey(token: string) {
  return `session:${token}`
}

export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString('hex')
  await redis.set(sessionKey(token), userId, 'EX', SESSION_TTL_SECONDS)
  return token
}

export async function getSessionUserId(token: string): Promise<string | null> {
  return redis.get(sessionKey(token))
}

export async function destroySession(token: string): Promise<void> {
  await redis.del(sessionKey(token))
}

/**
 * True when the caller is a native app rather than a browser.
 *
 * iOS and Android have no cookie jar, so the Expo client sends this header and
 * carries the session as a bearer credential instead. The browser never sends
 * it, which is what keeps the web session in an httpOnly cookie that page
 * scripts cannot read.
 */
export function isNativeClient(req: Request): boolean {
  return req.headers['x-client'] === 'native'
}

export function readSessionToken(req: Request): string | undefined {
  // Bearer first: a native client sends the same opaque session token here,
  // because it has nowhere to put a cookie.
  const authorization = req.headers.authorization
  if (authorization?.startsWith('Bearer ')) {
    return authorization.slice('Bearer '.length).trim() || undefined
  }

  const cookies = parse(req.headers.cookie ?? '')
  return cookies[SESSION_COOKIE_NAME]
}

export function setSessionCookie(res: Response, token: string): void {
  res.setHeader(
    'Set-Cookie',
    serialize(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: SESSION_TTL_SECONDS,
    }),
  )
}

export function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    serialize(SESSION_COOKIE_NAME, '', {
      httpOnly: true,
      secure: env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
      maxAge: 0,
    }),
  )
}
