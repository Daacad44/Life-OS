import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { LoginInput, PublicUser, SignupInput } from '@life-os/shared'

import { ApiError, api } from '@/lib/api'
import { clearSessionToken, setSessionToken } from '@/lib/session'

/** What signup and login return. Native additionally receives the session token. */
type SessionUser = PublicUser & { token?: string }

type AuthState = {
  user: PublicUser | null
  /** True until the first /auth/me has settled, so the router can hold still. */
  loading: boolean
  signIn: (input: LoginInput) => Promise<void>
  signUp: (input: SignupInput) => Promise<void>
  signOut: () => Promise<void>
}

const AuthContext = createContext<AuthState | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<PublicUser | null>(null)
  const [loading, setLoading] = useState(true)

  // Restore the session once at start. On native the stored token rides along
  // in the Authorization header; on web the cookie does the same job.
  useEffect(() => {
    let cancelled = false

    void (async () => {
      try {
        const me = await api.get<PublicUser>('/v1/auth/me')
        if (!cancelled) setUser(me)
      } catch (err) {
        // A 401 is the expected answer for a signed-out start, not a fault.
        // Anything else (offline, server down) also leaves us signed out, and
        // the login screen is the honest place to be.
        if (!cancelled) setUser(null)
        if (err instanceof ApiError && err.isUnauthorized) await clearSessionToken()
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [])

  const adopt = useCallback(async (session: SessionUser) => {
    const { token, ...publicUser } = session
    if (token) await setSessionToken(token)
    setUser(publicUser)
  }, [])

  const signIn = useCallback(
    async (input: LoginInput) => {
      await adopt(await api.post<SessionUser>('/v1/auth/login', input))
    },
    [adopt],
  )

  const signUp = useCallback(
    async (input: SignupInput) => {
      await adopt(await api.post<SessionUser>('/v1/auth/signup', input))
    },
    [adopt],
  )

  const signOut = useCallback(async () => {
    try {
      await api.post('/v1/auth/logout')
    } finally {
      // Clear locally whatever the server said. A failed logout call must not
      // leave someone stuck in an account they asked to leave.
      await clearSessionToken()
      setUser(null)
    }
  }, [])

  const value = useMemo(
    () => ({ user, loading, signIn, signUp, signOut }),
    [user, loading, signIn, signUp, signOut],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider')
  return ctx
}
