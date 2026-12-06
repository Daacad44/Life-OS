import { useMemo } from 'react'
import { StyleSheet, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { CalendarEvent } from '@life-os/shared'

import { api } from '@/lib/api'
import { useAuth } from '@/features/auth/AuthContext'
import { Card, Meta, Screen } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { colors, font, radius, space } from '@/theme'
import { formatDuration, localDateKey, localDateLabel, timeLabel } from '@/lib/datetime'

/** A gap shorter than this cannot hold deep work, so it is not offered as one. */
const MIN_DEEP_WORK_MINUTES = 60

export default function CalendarScreen() {
  const { user } = useAuth()
  const timezone = user?.timezone ?? 'UTC'

  const query = useQuery({
    queryKey: ['events'],
    queryFn: ({ signal }) => api.get<CalendarEvent[]>('/v1/events', signal),
  })

  const today = useMemo(() => {
    const key = localDateKey(new Date(), timezone)
    return (query.data ?? [])
      .filter((e) => localDateKey(new Date(e.startTime), timezone) === key)
      .sort((a, b) => Date.parse(a.startTime) - Date.parse(b.startTime))
  }, [query.data, timezone])

  const slots = useMemo(() => withGaps(today, timezone), [today, timezone])
  const longestGap = slots.reduce(
    (max, s) => (s.kind === 'gap' && s.minutes > max ? s.minutes : max),
    0,
  )

  return (
    <Screen>
      <ScreenHeader
        title={localDateLabel(new Date(), timezone)}
        subtitle={query.data ? `${today.length} events today` : undefined}
        action={{ icon: 'plus', label: 'Add an event', onPress: () => {} }}
      />

      <QueryBoundary
        data={today}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'Nothing on the calendar today',
          body: 'The whole day is free. That is the best condition for deep work — pick the task that needs it most.',
        }}
      >
        {() => (
          <View style={{ gap: space.md, paddingBottom: space.xxl }}>
            {longestGap >= MIN_DEEP_WORK_MINUTES ? (
              <Card highlight>
                <Text style={styles.insight}>
                  Your longest free block today is {formatDuration(longestGap)}.
                </Text>
                <Meta>
                  Long enough for one deep-work task. Anything shorter is admin time.
                </Meta>
              </Card>
            ) : null}

            {slots.map((slot) =>
              slot.kind === 'event' ? (
                <View key={slot.event.id} style={styles.row}>
                  <Text style={styles.time}>
                    {timeLabel(new Date(slot.event.startTime), timezone)}
                  </Text>
                  <View style={styles.eventCard}>
                    <Text style={styles.eventTitle}>{slot.event.title}</Text>
                    <Meta>
                      {slot.event.allDay
                        ? 'All day'
                        : `${timeLabel(new Date(slot.event.startTime), timezone)}–${timeLabel(new Date(slot.event.endTime), timezone)}`}
                    </Meta>
                  </View>
                </View>
              ) : (
                <View key={`gap-${slot.startTime}`} style={styles.row}>
                  <Text style={styles.time}>
                    {timeLabel(new Date(slot.startTime), timezone)}
                  </Text>
                  <View
                    style={[
                      styles.gapCard,
                      slot.minutes >= MIN_DEEP_WORK_MINUTES && styles.gapCardUsable,
                    ]}
                  >
                    <Text
                      style={[
                        styles.gapTitle,
                        slot.minutes >= MIN_DEEP_WORK_MINUTES && {
                          color: colors.accentText,
                        },
                      ]}
                    >
                      Free · {formatDuration(slot.minutes)}
                    </Text>
                    <Meta>
                      {slot.minutes >= MIN_DEEP_WORK_MINUTES
                        ? 'Long enough for deep work'
                        : 'Too short for deep work'}
                    </Meta>
                  </View>
                </View>
              ),
            )}
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}

/* ------------------------------------------------------------------ Helpers */

type Slot =
  | { kind: 'event'; event: CalendarEvent }
  | { kind: 'gap'; startTime: string; minutes: number }

/**
 * The day's events with the gaps between them made explicit.
 *
 * A calendar that only shows what is booked answers "what am I doing" but not
 * "where can this task go", which is the question that actually blocks a plan.
 */
function withGaps(events: CalendarEvent[], _timezone: string): Slot[] {
  const slots: Slot[] = []

  events.forEach((event, index) => {
    slots.push({ kind: 'event', event })

    const next = events[index + 1]
    if (!next) return

    const gapMs = Date.parse(next.startTime) - Date.parse(event.endTime)
    const minutes = Math.round(gapMs / 60_000)
    if (minutes >= 15) slots.push({ kind: 'gap', startTime: event.endTime, minutes })
  })

  return slots
}

const styles = StyleSheet.create({
  insight: {
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    fontWeight: font.weight.bold,
    lineHeight: 20,
    color: colors.text,
  },
  row: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  time: {
    width: 44,
    paddingTop: space.md,
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.bold,
    color: colors.textMuted,
  },
  eventCard: {
    flex: 1,
    backgroundColor: colors.surface,
    borderLeftWidth: 3,
    borderLeftColor: colors.blue,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: 3,
  },
  eventTitle: {
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    fontWeight: font.weight.semibold,
    color: colors.text,
  },
  gapCard: {
    flex: 1,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(94, 124, 163, 0.5)',
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    gap: 3,
  },
  gapCardUsable: {
    borderColor: 'rgba(245, 158, 11, 0.5)',
    backgroundColor: 'rgba(245, 158, 11, 0.07)',
  },
  gapTitle: {
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    fontWeight: font.weight.bold,
    color: colors.textMuted,
  },
})
