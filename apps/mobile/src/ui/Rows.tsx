import type { ReactNode } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Icon, type IconName } from './Icon'
import { colors, font, radius, space } from '@/theme'

type ListRowProps = {
  title: string
  /** One line under the title. Facts, not encouragement. */
  subtitle?: string
  /** Right-hand value: a count, a percentage, a time. */
  value?: string
  /** Draws the amber left edge. One per screen at most. */
  flagged?: boolean
  /** Struck through and dimmed. */
  done?: boolean
  left?: ReactNode
  right?: ReactNode
  onPress?: () => void
}

export function ListRow({
  title,
  subtitle,
  value,
  flagged,
  done,
  left,
  right,
  onPress,
}: ListRowProps) {
  const body = (
    <View style={[styles.row, flagged && styles.rowFlagged, done && styles.rowDone]}>
      {left}
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, done && styles.struck]} numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text style={styles.rowSubtitle} numberOfLines={1}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {value ? <Text style={styles.rowValue}>{value}</Text> : null}
      {right}
      {onPress ? <Icon name="chevronRight" size={15} color={colors.textFaint} /> : null}
    </View>
  )

  if (!onPress) return body

  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => (pressed ? { opacity: 0.75 } : null)}
    >
      {body}
    </Pressable>
  )
}

/** The circle a task row carries. Tapping it is the whole interaction. */
export function Checkbox({ done, onPress }: { done: boolean; onPress?: () => void }) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: done }}
      accessibilityLabel={done ? 'Mark as not done' : 'Mark as done'}
      onPress={onPress}
      hitSlop={10}
      style={[styles.checkbox, done && styles.checkboxDone]}
    >
      {done ? <Icon name="check" size={11} color={colors.onAccent} /> : null}
    </Pressable>
  )
}

/** A square tile with an icon, used by the menu and the stat grids. */
export function IconTile({ icon, accent }: { icon: IconName; accent?: boolean }) {
  return (
    <View style={[styles.tile, accent && { backgroundColor: colors.accentWash }]}>
      <Icon name={icon} size={17} color={accent ? colors.accent : colors.textMuted} />
    </View>
  )
}

/** A labelled horizontal bar — the shape most of this product's data takes. */
export function BarRow({
  label,
  value,
  fraction,
  accent,
}: {
  label: string
  value: string
  fraction: number
  accent?: boolean
}) {
  return (
    <View style={styles.barRow}>
      <Text style={styles.barLabel} numberOfLines={1}>
        {label}
      </Text>
      <View style={styles.barTrack}>
        <View
          style={[
            styles.barFill,
            {
              width: `${Math.max(0, Math.min(1, fraction)) * 100}%`,
              backgroundColor: accent ? colors.accent : colors.blue,
            },
          ]}
        />
      </View>
      <Text style={styles.barValue}>{value}</Text>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
  },
  rowFlagged: { borderLeftWidth: 3, borderLeftColor: colors.accent },
  rowDone: { backgroundColor: colors.surfaceMuted },
  rowText: { flex: 1, minWidth: 0, gap: 3 },
  rowTitle: {
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    fontWeight: font.weight.semibold,
    color: colors.text,
  },
  struck: { textDecorationLine: 'line-through', color: colors.textMuted },
  rowSubtitle: {
    fontFamily: font.family,
    fontSize: font.size.sm,
    color: colors.textMuted,
  },
  rowValue: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.bold,
    color: colors.textMuted,
  },

  checkbox: {
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#5E7CA3',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxDone: { backgroundColor: colors.accent, borderColor: colors.accent },

  tile: {
    width: 34,
    height: 34,
    borderRadius: radius.sm + 2,
    backgroundColor: 'rgba(63, 102, 152, 0.22)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  barRow: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  barLabel: {
    width: 78,
    fontFamily: font.family,
    fontSize: font.size.sm,
    color: colors.textBody,
  },
  barTrack: {
    flex: 1,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(19, 43, 74, 0.9)',
    overflow: 'hidden',
  },
  barFill: { height: 10, borderRadius: 5 },
  barValue: {
    width: 46,
    textAlign: 'right',
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.bold,
    color: colors.textMuted,
  },
})
