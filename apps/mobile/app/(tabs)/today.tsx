import { useMemo } from 'react'
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import type { DashboardResponse, Task } from '@life-os/shared'

import { api } from '@/lib/api'
import { useAuth } from '@/features/auth/AuthContext'
import { Body, Card, Heading, Meta, Screen, SectionLabel, StatTile, Title } from '@/ui'
import { Icon } from '@/ui/Icon'
import { colors, font, radius, space } from '@/theme'
import { greeting, localDateLabel, timeLabel } from '@/lib/datetime'

export default function TodayScreen() {
  const { user } = useAuth()
  const router = useRouter()

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['dashboard'],
    queryFn: ({ signal }) => api.get<DashboardResponse>('/v1/dashboard', signal),
  })

  // The next action is the point of this screen, so it is chosen here rather
  // than left for the eye to find among a list: the earliest thing still open.
  const nextUp = useMemo(() => pickNextAction(data), [data])

  const timezone = user?.timezone ?? 'UTC'

  if (isLoading) {
    return (
      <Screen scroll={false}>
        <View style={styles.center}>
          <ActivityIndicator color={colors.accent} />
        </View>
      </Screen>
    )
  }

  if (isError) {
    return (
      <Screen scroll={false}>
        <View style={styles.center}>
          <Heading>Could not load your day</Heading>
          <Body style={{ textAlign: 'center' }}>
            Hagid could not reach the server. Your data is safe.
          </Body>
          <Pressable
            accessibilityRole="button"
            onPress={() => void refetch()}
            style={styles.retry}
          >
            <Text style={styles.retryLabel}>Try again</Text>
          </Pressable>
        </View>
      </Screen>
    )
  }

  const rest = restOfToday(data, nextUp)
  const doneToday = (data?.todayTasks ?? []).filter((t) => t.status === 'DONE').length
  const totalToday = data?.todayTasks.length ?? 0

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.headerText}>
          <Text style={styles.date}>{localDateLabel(new Date(), timezone)}</Text>
          <Title>
            {greeting(new Date(), timezone)}
            {user?.name ? `, ${user.name.split(' ')[0]}` : ''}
          </Title>
        </View>
        <Pressable
          accessibilityRole="link"
          accessibilityLabel="Everything else"
          onPress={() => router.push('/menu')}
          style={styles.menuButton}
        >
          <Icon name="chevronRight" size={17} />
        </Pressable>
      </View>

      {nextUp ? (
        <Card highlight>
          <View style={styles.nextLabelRow}>
            <View style={styles.dot} />
            <Text style={styles.nextLabel}>Next up</Text>
          </View>
          <View style={{ gap: space.xs }}>
            <Text style={styles.nextTitle}>{nextUp.title}</Text>
            <Meta>{describeTask(nextUp, timezone)}</Meta>
          </View>
          <View style={styles.nextActions}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/(tabs)/focus')}
              style={styles.startButton}
            >
              <Icon name="play" size={15} color={colors.onAccent} />
              <Text style={styles.startLabel}>Start focus</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Reschedule this task"
              style={styles.iconButton}
            >
              <Icon name="repeat" size={17} />
            </Pressable>
          </View>
        </Card>
      ) : (
        <Card>
          <Heading>Nothing scheduled</Heading>
          <Body>
            Your day is clear. Add a task, or ask the coach to plan one around what is
            already in your calendar.
          </Body>
        </Card>
      )}

      {rest.length > 0 ? (
        <View style={styles.section}>
          <SectionLabel>Rest of today</SectionLabel>
          {rest.map((task) => (
            <View key={task.id} style={styles.row}>
              <Text style={styles.rowTime}>{taskTime(task, timezone)}</Text>
              <View style={styles.rowCard}>
                <Text style={styles.rowTitle}>{task.title}</Text>
                <Meta>{describeTask(task, timezone)}</Meta>
              </View>
            </View>
          ))}
        </View>
      ) : null}

      {totalToday > 0 ? (
        <View style={styles.stats}>
          <StatTile value={`${doneToday} of ${totalToday}`} label="Tasks done today" />
          <StatTile value={`${data?.goals.length ?? 0}`} label="Active goals" />
        </View>
      ) : null}
    </Screen>
  )
}

/* ------------------------------------------------------------------ Helpers */

/** The earliest open task, preferring anything already overdue. */
function pickNextAction(data: DashboardResponse | undefined): Task | null {
  if (!data) return null

  const open = [...data.overdueTasks, ...data.todayTasks].filter(
    (t) => t.status !== 'DONE',
  )
  if (open.length === 0) return null

  const dated = open.filter((t) => t.dueDate)
  if (dated.length === 0) return open[0] ?? null

  return (
    dated.reduce((earliest, task) =>
      Date.parse(task.dueDate!) < Date.parse(earliest.dueDate!) ? task : earliest,
    ) ?? null
  )
}

function restOfToday(data: DashboardResponse | undefined, nextUp: Task | null): Task[] {
  return (data?.todayTasks ?? [])
    .filter((t) => t.status !== 'DONE' && t.id !== nextUp?.id)
    .slice(0, 3)
}

function taskTime(task: Task, timezone: string): string {
  return task.dueDate ? timeLabel(new Date(task.dueDate), timezone) : 'Any'
}

function describeTask(task: Task, timezone: string): string {
  const parts: string[] = []
  if (task.dueDate) parts.push(timeLabel(new Date(task.dueDate), timezone))
  if (task.priority && task.priority !== 'MEDIUM') parts.push(task.priority.toLowerCase())
  return parts.join(' · ') || 'No time set'
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  retry: {
    marginTop: space.sm,
    paddingHorizontal: space.xl,
    paddingVertical: space.md,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
  },
  retryLabel: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.bold,
    color: colors.text,
  },

  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingTop: space.lg,
    paddingBottom: space.xl,
  },
  menuButton: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: { flex: 1, minWidth: 0, gap: space.xs },
  date: {
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.semibold,
    letterSpacing: 1,
    textTransform: 'uppercase',
    color: colors.accent,
  },

  nextLabelRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.accent },
  nextLabel: {
    fontFamily: font.family,
    fontSize: font.size.xs,
    fontWeight: font.weight.bold,
    letterSpacing: 1.1,
    textTransform: 'uppercase',
    color: colors.accent,
  },
  nextTitle: {
    fontFamily: font.family,
    fontSize: font.size.xl + 2,
    fontWeight: font.weight.bold,
    lineHeight: 25,
    letterSpacing: -0.2,
    color: colors.text,
  },
  nextActions: { flexDirection: 'row', gap: space.md },
  startButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: space.sm,
  },
  startLabel: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.bold,
    color: colors.onAccent,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },

  section: { gap: space.md, paddingTop: space.xl },
  row: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  rowTime: {
    width: 46,
    paddingTop: space.md,
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.bold,
    color: colors.textMuted,
  },
  rowCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: space.xs,
  },
  rowTitle: {
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    fontWeight: font.weight.semibold,
    color: colors.text,
  },

  stats: {
    flexDirection: 'row',
    gap: space.md,
    paddingTop: space.xl,
    paddingBottom: space.xxl,
  },
})
