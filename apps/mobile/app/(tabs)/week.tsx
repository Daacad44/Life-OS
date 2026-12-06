import { useMemo } from 'react'
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { DashboardResponse, Task } from '@life-os/shared'

import { api } from '@/lib/api'
import { useAuth } from '@/features/auth/AuthContext'
import { Body, Card, Heading, Meta, Screen, SectionLabel, Title } from '@/ui'
import { colors, font, space } from '@/theme'
import { localDateKey } from '@/lib/datetime'

/** Hours of real work a day can hold before the rest is wishful. */
const DAILY_CAPACITY_HOURS = 8
/** The track runs to 10h so an over-capacity day can visibly exceed the mark. */
const TRACK_HOURS = 10
/** Until tasks carry an estimate, each one stands for this much work. */
const ASSUMED_HOURS_PER_TASK = 1.5

const DAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

export default function WeekScreen() {
  const { user } = useAuth()
  const timezone = user?.timezone ?? 'UTC'

  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: ({ signal }) => api.get<DashboardResponse>('/v1/dashboard', signal),
  })

  const days = useMemo(() => buildWeek(data, timezone), [data, timezone])
  const overloaded = days.find((d) => d.hours > DAILY_CAPACITY_HOURS)

  if (isLoading) {
    return (
      <Screen scroll={false}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      </Screen>
    )
  }

  return (
    <Screen>
      <View style={styles.header}>
        <Title>This week</Title>
        <Meta>{DAILY_CAPACITY_HOURS}h capacity a day</Meta>
      </View>

      {overloaded ? (
        <Card highlight>
          <Heading>
            {overloaded.label} is {formatOver(overloaded.hours - DAILY_CAPACITY_HOURS)}{' '}
            over.
          </Heading>
          <Body>
            More work is scheduled than the day can hold. Move what has no deadline this
            week before the day arrives, rather than after it.
          </Body>
        </Card>
      ) : (
        <Card muted>
          <Heading>The week fits.</Heading>
          <Body>Nothing is scheduled beyond what a day can hold.</Body>
        </Card>
      )}

      <View style={styles.section}>
        <SectionLabel>Load per day</SectionLabel>
        {days.map((day) => (
          <View key={day.key} style={styles.row}>
            <Text style={[styles.dayLabel, day.isToday && { color: colors.text }]}>
              {day.label}
            </Text>
            <View style={styles.track}>
              <View
                style={[
                  styles.fill,
                  {
                    width: `${Math.min(100, (day.hours / TRACK_HOURS) * 100)}%`,
                    backgroundColor:
                      day.hours > DAILY_CAPACITY_HOURS ? colors.accent : colors.blue,
                  },
                ]}
              />
              <View style={styles.capacityMark} />
            </View>
            <Text style={styles.hours}>
              {day.hours === 0 ? '—' : `${trim(day.hours)}h`}
            </Text>
          </View>
        ))}
      </View>

      <Card muted style={{ marginTop: space.xl, marginBottom: space.xxl }}>
        <Body>
          Load is estimated at {ASSUMED_HOURS_PER_TASK}h a task until tasks carry their
          own estimate, and does not yet include calendar events.
        </Body>
      </Card>
    </Screen>
  )
}

/* ------------------------------------------------------------------ Helpers */

type Day = { key: string; label: string; hours: number; isToday: boolean }

function buildWeek(data: DashboardResponse | undefined, timezone: string): Day[] {
  const open = (data?.todayTasks ?? []).concat(data?.overdueTasks ?? [])
  const todayKey = localDateKey(new Date(), timezone)

  // Monday of the current week, in the user's own timezone.
  const now = new Date()
  const weekday = (now.getDay() + 6) % 7
  const monday = new Date(now)
  monday.setDate(now.getDate() - weekday)

  return DAY_LABELS.map((label, index) => {
    const date = new Date(monday)
    date.setDate(monday.getDate() + index)
    const key = localDateKey(date, timezone)

    const count = open.filter((task: Task) => {
      if (!task.dueDate || task.status === 'DONE') return false
      return localDateKey(new Date(task.dueDate), timezone) === key
    }).length

    return {
      key,
      label,
      hours: count * ASSUMED_HOURS_PER_TASK,
      isToday: key === todayKey,
    }
  })
}

function trim(hours: number): string {
  return Number.isInteger(hours) ? String(hours) : hours.toFixed(1).replace(/\.0$/, '')
}

function formatOver(hours: number): string {
  const minutes = Math.round(hours * 60)
  return minutes >= 60 ? `${trim(minutes / 60)} hours` : `${minutes} minutes`
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: { paddingTop: space.lg, paddingBottom: space.xl, gap: space.xs },
  section: { gap: space.lg, paddingTop: space.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  dayLabel: {
    width: 34,
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.bold,
    color: colors.textMuted,
  },
  track: {
    flex: 1,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(19, 43, 74, 0.9)',
    overflow: 'hidden',
    justifyContent: 'center',
  },
  fill: { height: 12, borderRadius: 6, position: 'absolute', left: 0 },
  capacityMark: {
    position: 'absolute',
    left: `${(DAILY_CAPACITY_HOURS / TRACK_HOURS) * 100}%`,
    width: 2,
    height: 12,
    backgroundColor: 'rgba(248, 250, 252, 0.45)',
  },
  hours: {
    width: 38,
    textAlign: 'right',
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.bold,
    color: colors.textMuted,
  },
})
