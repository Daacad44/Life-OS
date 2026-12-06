import type { Request, Response } from 'express'
import { signup, login, toPublicUser } from '../services/authService.js'
import {
  createSession,
  destroySession,
  readSessionToken,
  setSessionCookie,
  clearSessionCookie,
  isNativeClient,
} from '../services/sessionService.js'

/**
 * The session payload returned to the client.
 *
 * The cookie is set either way. The token is echoed in the body only for a
 * native client, which has no cookie jar and must hold the session itself. A
 * browser never receives it, so the web session stays in an httpOnly cookie
 * that page scripts — and therefore an XSS — cannot read.
 */
function sessionPayload(
  req: Request,
  user: Parameters<typeof toPublicUser>[0],
  token: string,
) {
  const publicUser = toPublicUser(user)
  return isNativeClient(req) ? { ...publicUser, token } : publicUser
}

export async function handleSignup(req: Request, res: Response) {
  const user = await signup(req.body)
  const token = await createSession(user.id)
  setSessionCookie(res, token)
  res.status(201).json({ success: true, data: sessionPayload(req, user, token) })
}

export async function handleLogin(req: Request, res: Response) {
  const user = await login(req.body)
  const token = await createSession(user.id)
  setSessionCookie(res, token)
  res.json({ success: true, data: sessionPayload(req, user, token) })
}

export async function handleLogout(req: Request, res: Response) {
  const token = readSessionToken(req)
  if (token) {
    await destroySession(token)
  }
  clearSessionCookie(res)
  res.json({ success: true, data: null })
}

export function handleMe(req: Request, res: Response) {
  res.json({ success: true, data: toPublicUser(req.user!) })
}
