import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'

const TOKEN_KEY = 'hagid.session'

/**
 * Where the session lives on each platform.
 *
 * Native has no cookie jar, so the API hands the app its session token and the
 * app keeps it in the Keychain (iOS) or Keystore (Android) through SecureStore.
 *
 * Web never stores the token at all. There the API sets an httpOnly cookie that
 * page scripts cannot read, which survives an XSS; copying the token into
 * localStorage to share one code path would throw that away. So on web these
 * functions are deliberately no-ops and `credentials: 'include'` does the work.
 */
const isWeb = Platform.OS === 'web'

export async function getSessionToken(): Promise<string | null> {
  if (isWeb) return null
  try {
    return await SecureStore.getItemAsync(TOKEN_KEY)
  } catch {
    // A corrupt or unreadable keychain entry means no session, not a crash.
    return null
  }
}

export async function setSessionToken(token: string): Promise<void> {
  if (isWeb) return
  await SecureStore.setItemAsync(TOKEN_KEY, token, {
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  })
}

export async function clearSessionToken(): Promise<void> {
  if (isWeb) return
  try {
    await SecureStore.deleteItemAsync(TOKEN_KEY)
  } catch {
    // Already gone is the outcome we wanted.
  }
}

/** True when this platform carries the session itself rather than in a cookie. */
export const usesBearerToken = !isWeb
