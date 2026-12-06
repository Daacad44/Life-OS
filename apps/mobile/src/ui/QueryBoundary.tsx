import type { ReactNode } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'

import { ApiError } from '@/lib/api'
import { colors, font, radius, space } from '@/theme'

type Props<T> = {
  data: T[] | undefined
  isLoading: boolean
  error: unknown
  refetch: () => void
  /** What this screen holds when it has something. Shown instead of a bare 0. */
  empty: { title: string; body: string; action?: { label: string; onPress: () => void } }
  children: (data: T[]) => ReactNode
}

/**
 * Loading, failure and emptiness, handled the same way on every screen.
 *
 * The empty case takes real copy rather than rendering a zero. A new user's
 * first impression of the web app is four counters reading 0, which teaches
 * them the product is empty; an empty state should say what the screen will
 * hold and offer the one action that fills it.
 */
export function QueryBoundary<T>({
  data,
  isLoading,
  error,
  refetch,
  empty,
  children,
}: Props<T>) {
  if (isLoading) {
    return (
      <View style={styles.centre}>
        <ActivityIndicator color={colors.accent} />
      </View>
    )
  }

  if (error) {
    const message =
      error instanceof ApiError && error.status !== 0
        ? error.message
        : 'Hagid could not reach the server. Your data is safe.'

    return (
      <View style={styles.centre}>
        <Text style={styles.title}>Could not load this</Text>
        <Text style={styles.body}>{message}</Text>
        <Pressable accessibilityRole="button" onPress={refetch} style={styles.button}>
          <Text style={styles.buttonLabel}>Try again</Text>
        </Pressable>
      </View>
    )
  }

  if (!data || data.length === 0) {
    return (
      <View style={styles.centre}>
        <Text style={styles.title}>{empty.title}</Text>
        <Text style={styles.body}>{empty.body}</Text>
        {empty.action ? (
          <Pressable
            accessibilityRole="button"
            onPress={empty.action.onPress}
            style={[styles.button, styles.buttonPrimary]}
          >
            <Text style={[styles.buttonLabel, { color: colors.onAccent }]}>
              {empty.action.label}
            </Text>
          </Pressable>
        ) : null}
      </View>
    )
  }

  return <>{children(data)}</>
}

const styles = StyleSheet.create({
  centre: {
    flex: 1,
    minHeight: 280,
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
  },
  title: {
    fontFamily: font.family,
    fontSize: font.size.lg,
    fontWeight: font.weight.bold,
    color: colors.text,
    textAlign: 'center',
  },
  body: {
    fontFamily: font.family,
    fontSize: font.size.md,
    lineHeight: 20,
    color: colors.textMuted,
    textAlign: 'center',
  },
  button: {
    marginTop: space.sm,
    minHeight: 44,
    paddingHorizontal: space.xl,
    justifyContent: 'center',
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  buttonPrimary: { backgroundColor: colors.accent, borderWidth: 0 },
  buttonLabel: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.bold,
    color: colors.text,
  },
})
