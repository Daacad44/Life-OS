import { useEffect } from 'react'
import { ActivityIndicator, View } from 'react-native'
import { Slot, useRouter, useSegments } from 'expo-router'
import { StatusBar } from 'expo-status-bar'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'

import { AuthProvider, useAuth } from '@/features/auth/AuthContext'
import { ApiError } from '@/lib/api'
import { colors } from '@/theme'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        // A 401 means the session is gone; retrying cannot fix that and only
        // delays the redirect to login. Same for any 4xx we caused ourselves.
        if (error instanceof ApiError && error.status >= 400 && error.status < 500)
          return false
        return failureCount < 2
      },
    },
  },
})

/**
 * Sends the user to the right half of the app.
 *
 * Expo Router renders the tree before this runs, so redirecting happens in an
 * effect rather than during render — navigating mid-render throws.
 */
function Gate() {
  const { user, loading } = useAuth()
  const segments = useSegments()
  const router = useRouter()

  useEffect(() => {
    if (loading) return

    const inAuthFlow = segments[0] === '(auth)'

    if (!user && !inAuthFlow) {
      router.replace('/(auth)/login')
    } else if (user && inAuthFlow) {
      router.replace('/(tabs)/today')
    }
  }, [user, loading, segments, router])

  if (loading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: colors.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <ActivityIndicator color={colors.accent} size="large" />
      </View>
    )
  }

  return <Slot />
}

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <StatusBar style="light" />
          <Gate />
        </AuthProvider>
      </QueryClientProvider>
    </SafeAreaProvider>
  )
}
