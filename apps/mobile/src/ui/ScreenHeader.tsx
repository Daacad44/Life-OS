import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'

import { Icon, type IconName } from './Icon'
import { colors, font, radius, space } from '@/theme'

type Props = {
  title: string
  /** One line of context. Keep it factual — a count, a date, a state. */
  subtitle?: string
  /** A single action. The header carries at most one, which is the point. */
  action?: { icon: IconName; label: string; onPress: () => void; primary?: boolean }
  /** Hide the back arrow on a screen reached from a tab rather than pushed. */
  back?: boolean
}

/**
 * The header every screen shares: a title, one line under it, one action.
 *
 * The web app's header crams six icon buttons next to a title that truncates
 * to "Dash…" on a phone. One action is the budget here, and anything else
 * belongs on the screen itself or in the menu.
 */
export function ScreenHeader({ title, subtitle, action, back = true }: Props) {
  const router = useRouter()

  return (
    <View style={styles.row}>
      {back ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Go back"
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace('/(tabs)/today')
          }
          style={styles.backButton}
        >
          <Icon name="chevronLeft" size={16} />
        </Pressable>
      ) : null}

      <View style={styles.text}>
        <Text style={styles.title} numberOfLines={1}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.subtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>

      {action ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={action.label}
          onPress={action.onPress}
          style={[styles.action, action.primary !== false && styles.actionPrimary]}
        >
          <Icon
            name={action.icon}
            size={17}
            color={action.primary !== false ? colors.onAccent : colors.textMuted}
          />
        </Pressable>
      ) : null}
    </View>
  )
}

/** Wraps a screen's body in the gap rhythm the cards are designed for. */
export function Section({
  children,
  gap = space.md,
}: {
  children: ReactNode
  gap?: number
}) {
  return <View style={{ gap }}>{children}</View>
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: space.xxl,
    paddingBottom: space.lg,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: 'rgba(248, 250, 252, 0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, minWidth: 0, gap: 1 },
  title: {
    fontFamily: font.family,
    fontSize: 18,
    fontWeight: font.weight.heavy,
    letterSpacing: -0.35,
    color: colors.text,
  },
  subtitle: {
    fontFamily: font.family,
    fontSize: font.size.xs + 0.5,
    fontWeight: font.weight.medium,
    color: colors.textMuted,
  },
  action: {
    width: 36,
    height: 36,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(248, 250, 252, 0.12)',
  },
  actionPrimary: { backgroundColor: colors.accent, borderWidth: 0 },
})
