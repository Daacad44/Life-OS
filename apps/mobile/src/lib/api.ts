import Constants from 'expo-constants'
import type { ApiResponse } from '@life-os/shared'

import { getSessionToken, usesBearerToken } from './session'

/**
 * The API base URL.
 *
 * EXPO_PUBLIC_API_URL wins so EAS build profiles can point a development build
 * at a local server; app.json's `extra.apiUrl` is the shipped default.
 */
export const API_URL: string =
  process.env.EXPO_PUBLIC_API_URL ??
  (Constants.expoConfig?.extra as { apiUrl?: string } | undefined)?.apiUrl ??
  'https://api.hagid.app'

export class ApiError extends Error {
  readonly status: number
  readonly code: string

  constructor(status: number, code: string, message: string) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
  }

  /** The session is gone or was never there — the router should show login. */
  get isUnauthorized(): boolean {
    return this.status === 401
  }
}

type RequestOptions = {
  method?: 'GET' | 'POST' | 'PATCH' | 'DELETE'
  body?: unknown
  signal?: AbortSignal
}

async function buildHeaders(): Promise<Record<string, string>> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }

  if (usesBearerToken) {
    // Tells the API this client has no cookie jar, so signup and login should
    // return the session token in the body for the app to keep.
    headers['X-Client'] = 'native'
    const token = await getSessionToken()
    if (token) headers.Authorization = `Bearer ${token}`
  }

  return headers
}

/**
 * One request against the API, unwrapping its `{ success, data }` envelope.
 *
 * Throws ApiError for anything the server reports as a failure, and for a
 * response that is not JSON at all — a proxy error page or a cold start would
 * otherwise surface as an unreadable JSON parse error deep inside a query.
 */
export async function apiFetch<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const { method = 'GET', body, signal } = options

  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers: await buildHeaders(),
      // Ignored on native; on web this is what carries the session cookie.
      credentials: 'include',
      body: body === undefined ? undefined : JSON.stringify(body),
      signal,
    })
  } catch {
    // fetch only rejects for transport failures: offline, DNS, TLS, timeout.
    throw new ApiError(0, 'NETWORK', 'Could not reach Hagid. Check your connection.')
  }

  if (res.status === 204) return null as T

  let payload: ApiResponse<T>
  try {
    payload = (await res.json()) as ApiResponse<T>
  } catch {
    throw new ApiError(
      res.status,
      'BAD_RESPONSE',
      `Unexpected response from the server (${res.status}).`,
    )
  }

  if (!payload.success) {
    throw new ApiError(res.status, payload.error.code, payload.error.message)
  }

  return payload.data
}

/**
 * POST something that answers with a plain-text stream rather than the JSON
 * envelope — today only the coach.
 *
 * The whole body is awaited instead of being read chunk by chunk: React
 * Native's fetch does not expose a response body reader reliably across iOS and
 * Android, so a token-by-token render would work on web and silently fail on a
 * phone. The reply therefore arrives whole. Streaming is worth adding later
 * through an EventSource-style transport that works on all three platforms.
 *
 * An error before the first chunk still arrives as JSON, which is what the
 * server does deliberately, so that case is unwrapped here.
 */
export async function apiPostText(
  path: string,
  body: unknown,
  signal?: AbortSignal,
): Promise<string> {
  let res: Response
  try {
    res = await fetch(`${API_URL}${path}`, {
      method: 'POST',
      headers: await buildHeaders(),
      credentials: 'include',
      body: JSON.stringify(body),
      signal,
    })
  } catch {
    throw new ApiError(0, 'NETWORK', 'Could not reach Hagid. Check your connection.')
  }

  const text = await res.text()

  if (!res.ok) {
    try {
      const payload = JSON.parse(text) as ApiResponse<never>
      if (!payload.success)
        throw new ApiError(res.status, payload.error.code, payload.error.message)
    } catch (err) {
      if (err instanceof ApiError) throw err
    }
    throw new ApiError(res.status, 'REQUEST_FAILED', `Request failed (${res.status}).`)
  }

  return text
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) =>
    apiFetch<T>(path, { method: 'GET', signal }),
  post: <T>(path: string, body?: unknown) => apiFetch<T>(path, { method: 'POST', body }),
  patch: <T>(path: string, body?: unknown) =>
    apiFetch<T>(path, { method: 'PATCH', body }),
  delete: <T>(path: string) => apiFetch<T>(path, { method: 'DELETE' }),
}
