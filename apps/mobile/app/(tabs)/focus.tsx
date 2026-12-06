import { useEffect, useRef, useState } from 'react'
import { AppState, Pressable, StyleSheet, Text, View } from 'react-native'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import Svg, { Circle } from 'react-native-svg'
import type { FocusSession } from '@life-os/shared'

import { ApiError, api } from '@/lib/api'
import { Body, Heading, Screen, SectionLabel } from '@/ui'
import { Icon } from '@/ui/Icon'
import { colors, font, radius, space } from '@/theme'
import { formatClock, formatDuration } from '@/lib/datetime'

const DEFAULT_MINUTES = 90
const RING_SIZE = 240
const RING_RADIUS = 110
const CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS

export default function FocusScreen() {
  const queryClient = useQueryClient()
  const [session, setSession] = useState<FocusSession | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [error, setError] = useState<string | null>(null)

  // The session's start time is the source of truth, not a tick count. A timer
  // that counts interval fires drifts, and loses everything while the app is
  // backgrounded — iOS and Android both stop JS timers there.
  const startedAt = useRef<number | null>(null)

  useEffect(() => {
    if (!session) return

    function sync() {
      if (startedAt.current === null) return
      setElapsed(Math.floor((Date.now() - startedAt.current) / 1000))
    }

    sync()
    const id = setInterval(sync, 1000)
    // Recompute the moment the app comes back, rather than resuming from where
    // the timer was frozen.
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') sync()
    })

    return () => {
      clearInterval(id)
      sub.remove()
    }
  }, [session])

  const start = useMutation({
    mutationFn: () => api.post<FocusSession>('/v1/focus/start'),
    onSuccess: (created) => {
      setError(null)
      startedAt.current = Date.parse(created.startedAt)
      setSession(created)
    },
    onError: (err) =>
      setError(err instanceof ApiError ? err.message : 'Could not start the session.'),
  })

  const end = useMutation({
    mutationFn: (sessionId: string) =>
      api.post<FocusSession>('/v1/focus/end', { sessionId }),
    onSuccess: () => {
      startedAt.current = null
      setSession(null)
      setElapsed(0)
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (err) =>
      setError(err instanceof ApiError ? err.message : 'Could not end the session.'),
  })

  if (!session) {
    return (
      <Screen deep scroll={false}>
        <View style={styles.idle}>
          <View style={{ gap: space.sm, alignItems: 'center' }}>
            <Heading>Focus</Heading>
            <Body style={{ textAlign: 'center' }}>
              One block, one task, nothing else on screen. Hagid records when you actually
              do deep work so it can plan around it.
            </Body>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable
            accessibilityRole="button"
            onPress={() => start.mutate()}
            disabled={start.isPending}
            style={({ pressed }) => [styles.bigButton, pressed && { opacity: 0.85 }]}
          >
            <Icon name="play" size={22} color={colors.onAccent} />
            <Text style={styles.bigButtonLabel}>
              {start.isPending ? 'Starting…' : `Start ${DEFAULT_MINUTES} minutes`}
            </Text>
          </Pressable>
        </View>
      </Screen>
    )
  }

  const target = DEFAULT_MINUTES * 60
  const remaining = Math.max(0, target - elapsed)
  const progress = Math.min(1, elapsed / target)

  return (
    <Screen deep scroll={false}>
      <View style={styles.running}>
        <View style={styles.pill}>
          <View style={styles.pillDot} />
          <Text style={styles.pillLabel}>Focusing</Text>
        </View>

        <View style={styles.ringWrap}>
          <Svg
            width={RING_SIZE}
            height={RING_SIZE}
            viewBox={`0 0 ${RING_SIZE} ${RING_SIZE}`}
            accessibilityRole="image"
            accessibilityLabel={`${formatDuration(elapsed / 60)} elapsed of ${DEFAULT_MINUTES} minutes`}
          >
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke={colors.surface}
              strokeWidth={11}
            />
            <Circle
              cx={RING_SIZE / 2}
              cy={RING_SIZE / 2}
              r={RING_RADIUS}
              fill="none"
              stroke={colors.accent}
              strokeWidth={11}
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={CIRCUMFERENCE * (1 - progress)}
              transform={`rotate(-90 ${RING_SIZE / 2} ${RING_SIZE / 2})`}
            />
          </Svg>
          <View style={styles.ringCentre} pointerEvents="none">
            <Text style={styles.clock}>{formatClock(remaining)}</Text>
            <Text style={styles.clockLabel}>remaining</Text>
          </View>
        </View>

        <View style={styles.stats}>
          <Stat value={formatDuration(elapsed / 60)} label="Elapsed" />
          <Stat value={`${DEFAULT_MINUTES}m`} label="Target" />
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <Pressable
          accessibilityRole="button"
          onPress={() => end.mutate(session.id)}
          disabled={end.isPending}
          style={({ pressed }) => [styles.bigButton, pressed && { opacity: 0.85 }]}
        >
          <Text style={styles.bigButtonLabel}>
            {end.isPending ? 'Saving…' : 'End session'}
          </Text>
        </Pressable>
      </View>
    </Screen>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <SectionLabel>{label}</SectionLabel>
    </View>
  )
}

const styles = StyleSheet.create({
  idle: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xxl },
  running: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.xl },

  pill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    backgroundColor: colors.accentWash,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  pillDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.accent },
  pillLabel: {
    fontFamily: font.family,
    fontSize: font.size.xs,
    fontWeight: font.weight.bold,
    letterSpacing: 0.7,
    textTransform: 'uppercase',
    color: colors.accent,
  },

  ringWrap: {
    width: RING_SIZE,
    height: RING_SIZE,
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringCentre: { position: 'absolute', alignItems: 'center', gap: 2 },
  clock: {
    fontFamily: font.family,
    fontSize: 52,
    fontWeight: font.weight.heavy,
    letterSpacing: -2,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  clockLabel: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.semibold,
    color: colors.textMuted,
  },

  stats: { flexDirection: 'row', gap: space.md, alignSelf: 'stretch' },
  stat: {
    flex: 1,
    backgroundColor: 'rgba(15, 37, 65, 0.9)',
    borderRadius: radius.lg,
    padding: space.md,
    alignItems: 'center',
    gap: space.xs,
  },
  statValue: {
    fontFamily: font.family,
    fontSize: font.size.xl,
    fontWeight: font.weight.heavy,
    letterSpacing: -0.3,
    color: colors.text,
  },

  bigButton: {
    alignSelf: 'stretch',
    minHeight: 56,
    borderRadius: radius.xl,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  bigButtonLabel: {
    fontFamily: font.family,
    fontSize: font.size.lg,
    fontWeight: font.weight.bold,
    color: colors.onAccent,
  },

  error: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.semibold,
    color: colors.danger,
    textAlign: 'center',
  },
})
