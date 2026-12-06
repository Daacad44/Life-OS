import type { ReactNode } from 'react'
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  ScrollView,
  StyleSheet,
  Text,
  type TextProps,
  View,
  type ViewProps,
  type ViewStyle,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { colors, font, radius, space, TAP_TARGET } from '@/theme'

/* ------------------------------------------------------------------ Screen */

type ScreenProps = {
  children: ReactNode
  /** Set false for a screen that manages its own scrolling, such as a chat. */
  scroll?: boolean
  /** Immersive screens (focus) sit on the deeper background. */
  deep?: boolean
}

/**
 * Every screen's outer shell: safe area, background, and the horizontal gutter.
 *
 * The web build renders this too, so the content is capped at a phone's width
 * and centred rather than stretched across a desktop window — the layouts are
 * designed for one column and a 1400px-wide row of cards reads as a mistake.
 */
export function Screen({ children, scroll = true, deep = false }: ScreenProps) {
  const body = (
    <View style={styles.screenInner}>
      <View style={styles.screenColumn}>{children}</View>
    </View>
  )

  return (
    <SafeAreaView
      style={[styles.screen, deep && { backgroundColor: colors.bgDeep }]}
      edges={['top', 'left', 'right']}
    >
      {scroll ? (
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {body}
        </ScrollView>
      ) : (
        body
      )}
    </SafeAreaView>
  )
}

/* ------------------------------------------------------------------- Texts */

type TypeProps = TextProps & { children: ReactNode; color?: string }

export function Title({ children, color, style, ...rest }: TypeProps) {
  return (
    <Text style={[styles.title, color ? { color } : null, style]} {...rest}>
      {children}
    </Text>
  )
}

export function Heading({ children, color, style, ...rest }: TypeProps) {
  return (
    <Text style={[styles.heading, color ? { color } : null, style]} {...rest}>
      {children}
    </Text>
  )
}

export function Body({ children, color, style, ...rest }: TypeProps) {
  return (
    <Text style={[styles.body, color ? { color } : null, style]} {...rest}>
      {children}
    </Text>
  )
}

export function Meta({ children, color, style, ...rest }: TypeProps) {
  return (
    <Text style={[styles.meta, color ? { color } : null, style]} {...rest}>
      {children}
    </Text>
  )
}

/** All-caps section label. Purely a signpost, so it is never the accent twice. */
export function SectionLabel({
  children,
  accent = false,
}: {
  children: ReactNode
  accent?: boolean
}) {
  return (
    <Text style={[styles.sectionLabel, accent && { color: colors.accent }]}>
      {children}
    </Text>
  )
}

/* ------------------------------------------------------------------- Cards */

type CardProps = ViewProps & {
  children: ReactNode
  /** Draws the amber border. Reserve it for the one thing that matters here. */
  highlight?: boolean
  /** A card that is present but not the point. */
  muted?: boolean
}

export function Card({ children, highlight, muted, style, ...rest }: CardProps) {
  return (
    <View
      style={[
        styles.card,
        muted && styles.cardMuted,
        highlight && styles.cardHighlight,
        style as ViewStyle,
      ]}
      {...rest}
    >
      {children}
    </View>
  )
}

/* ----------------------------------------------------------------- Buttons */

type ButtonProps = Omit<PressableProps, 'children' | 'style'> & {
  label: string
  variant?: 'primary' | 'secondary' | 'ghost'
  loading?: boolean
  full?: boolean
  icon?: ReactNode
}

export function Button({
  label,
  variant = 'primary',
  loading = false,
  full = false,
  icon,
  disabled,
  ...rest
}: ButtonProps) {
  const isPrimary = variant === 'primary'
  const inactive = disabled || loading

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!inactive, busy: loading }}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        variant === 'primary' && styles.buttonPrimary,
        variant === 'secondary' && styles.buttonSecondary,
        variant === 'ghost' && styles.buttonGhost,
        full && { alignSelf: 'stretch' },
        pressed && { opacity: 0.85 },
        inactive && { opacity: 0.5 },
      ]}
      {...rest}
    >
      {loading ? (
        <ActivityIndicator
          color={isPrimary ? colors.onAccent : colors.text}
          size="small"
        />
      ) : (
        <>
          {icon}
          <Text
            style={[
              styles.buttonLabel,
              { color: isPrimary ? colors.onAccent : colors.text },
              variant === 'ghost' && { color: colors.textMuted },
            ]}
          >
            {label}
          </Text>
        </>
      )}
    </Pressable>
  )
}

/* ------------------------------------------------------------------- Parts */

/** Horizontal progress bar. `value` is 0–1; anything outside is clamped. */
export function ProgressBar({
  value,
  accent = true,
}: {
  value: number
  accent?: boolean
}) {
  const pct = Math.max(0, Math.min(1, value)) * 100
  return (
    <View style={styles.progressTrack}>
      <View
        style={[
          styles.progressFill,
          { width: `${pct}%`, backgroundColor: accent ? colors.accent : colors.blue },
        ]}
      />
    </View>
  )
}

/** A small number with its label. Used sparingly, and never above the fold. */
export function StatTile({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.statTile}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.meta}>{label}</Text>
    </View>
  )
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'neutral' | 'accent'
}) {
  return (
    <View style={[styles.badge, tone === 'accent' && styles.badgeAccent]}>
      <Text style={[styles.badgeText, tone === 'accent' && { color: colors.accentText }]}>
        {children}
      </Text>
    </View>
  )
}

/** Vertical spacer, for the rare case where a gap is not structural. */
export function Spacer({ size = space.lg }: { size?: number }) {
  return <View style={{ height: size }} />
}

/* ------------------------------------------------------------------ Styles */

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  scrollContent: { flexGrow: 1 },
  screenInner: { flex: 1, alignItems: 'center' },
  // Capped so the web build reads as one column rather than a stretched row.
  screenColumn: { flex: 1, width: '100%', maxWidth: 480, paddingHorizontal: space.xl },

  title: {
    fontFamily: font.family,
    fontSize: font.size.xxl,
    fontWeight: font.weight.heavy,
    letterSpacing: -0.4,
    color: colors.text,
  },
  heading: {
    fontFamily: font.family,
    fontSize: font.size.lg,
    fontWeight: font.weight.bold,
    letterSpacing: -0.2,
    color: colors.text,
  },
  body: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.regular,
    lineHeight: 20,
    color: colors.textBody,
  },
  meta: {
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.medium,
    color: colors.textMuted,
  },
  sectionLabel: {
    fontFamily: font.family,
    fontSize: font.size.xs,
    fontWeight: font.weight.bold,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: colors.textMuted,
  },

  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.xl,
    padding: space.lg,
    gap: space.md,
  },
  cardMuted: { backgroundColor: colors.surfaceMuted },
  cardHighlight: { borderWidth: 1, borderColor: colors.accentBorder },

  button: {
    minHeight: TAP_TARGET,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  buttonPrimary: { backgroundColor: colors.accent },
  buttonSecondary: { borderWidth: 1, borderColor: colors.borderStrong },
  buttonGhost: { borderWidth: 1, borderColor: colors.borderStrong },
  buttonLabel: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.bold,
  },

  progressTrack: {
    height: 9,
    borderRadius: 5,
    backgroundColor: 'rgba(11, 31, 58, 0.85)',
    overflow: 'hidden',
  },
  progressFill: { height: 9, borderRadius: 5 },

  statTile: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    padding: space.md,
    gap: space.xs,
  },
  statValue: {
    fontFamily: font.family,
    fontSize: font.size.xl,
    fontWeight: font.weight.heavy,
    letterSpacing: -0.3,
    color: colors.text,
  },

  badge: {
    borderRadius: 6,
    paddingHorizontal: 7,
    paddingVertical: 3,
    backgroundColor: 'rgba(63, 102, 152, 0.3)',
    alignSelf: 'flex-start',
  },
  badgeAccent: { backgroundColor: 'rgba(245, 158, 11, 0.16)' },
  badgeText: {
    fontFamily: font.family,
    fontSize: font.size.xs,
    fontWeight: font.weight.bold,
    color: colors.textBody,
  },
})
