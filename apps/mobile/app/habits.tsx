import { useMemo } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Habit } from '@life-os/shared'

import { api } from '@/lib/api'
import { useAuth } from '@/features/auth/AuthContext'
import { Card, Meta, Screen } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { colors, font, radius, space } from '@/theme'
import { localDateKey } from '@/lib/datetime'

const DAY_INITIALS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const

export default function HabitsScreen() {
  const { user } = useAuth()
  const timezone = user?.timezone ?? 'UTC'
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['habits'],
    queryFn: ({ signal }) => api.get<Habit[]>('/v1/habits', signal),
  })

  const checkIn = useMutation({
    mutationFn: (habitId: string) => api.post(`/v1/habits/${habitId}/checkin`, {}),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['habits'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const week = useMemo(() => weekKeys(timezone), [timezone])
  const todayKey = localDateKey(new Date(), timezone)
  const doneToday = (query.data ?? []).filter((h) => isDone(h, todayKey)).length

  return (
    <Screen>
      <ScreenHeader
        title="Habits"
        subtitle={
          query.data ? `${doneToday} of ${query.data.length} done today` : undefined
        }
        action={{ icon: 'plus', label: 'Add a habit', onPress: () => {} }}
      />

      <QueryBoundary
        data={query.data}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'No habits tracked',
          body: 'A habit is something you want to hold week after week. Hagid records when you keep it and tells you when one starts slipping.',
        }}
      >
        {(habits) => (
          <View style={{ gap: space.md, paddingBottom: space.xxl }}>
            <View style={styles.dayRow}>
              {DAY_INITIALS.map((initial, index) => (
                <Text
                  key={`${initial}-${index}`}
                  style={[
                    styles.dayLabel,
                    week[index] === todayKey && { color: colors.accent },
                  ]}
                >
                  {initial}
                </Text>
              ))}
            </View>

            {habits.map((habit) => {
              const done = isDone(habit, todayKey)
              return (
                <Card key={habit.id} muted={!done}>
                  <View style={styles.header}>
                    <Text style={styles.title} numberOfLines={1}>
                      {habit.title}
                    </Text>
                    <Meta>
                      {habit.streak > 0 ? `${habit.streak} days` : 'Not started'}
                    </Meta>
                  </View>

                  <View style={styles.cells}>
                    {week.map((key) => (
                      <View
                        key={key}
                        style={[
                          styles.cell,
                          isDone(habit, key) && styles.cellDone,
                          key === todayKey && !isDone(habit, key) && styles.cellToday,
                        ]}
                      />
                    ))}
                  </View>

                  {!done ? (
                    <Pressable
                      accessibilityRole="button"
                      onPress={() => checkIn.mutate(habit.id)}
                      style={({ pressed }) => [
                        styles.checkIn,
                        pressed && { opacity: 0.85 },
                      ]}
                    >
                      <Text style={styles.checkInLabel}>Mark done today</Text>
                    </Pressable>
                  ) : null}
                </Card>
              )
            })}
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}

/* ------------------------------------------------------------------ Helpers */

/** Monday to Sunday of the current week as date keys in the user's timezone. */
function weekKeys(timezone: string): string[] {
  const now = new Date()
  const weekday = (now.getDay() + 6) % 7
  return Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now)
    date.setDate(now.getDate() - weekday + index)
    return localDateKey(date, timezone)
  })
}

function isDone(habit: Habit, dateKey: string): boolean {
  return habit.checkins.some((c) => c.done && c.date.slice(0, 10) === dateKey)
}

const styles = StyleSheet.create({
  dayRow: { flexDirection: 'row', gap: 7, paddingBottom: space.xs },
  dayLabel: {
    flex: 1,
    textAlign: 'center',
    fontFamily: font.family,
    fontSize: font.size.xs,
    fontWeight: font.weight.bold,
    color: colors.textFaint,
  },
  header: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  title: {
    flex: 1,
    fontFamily: font.family,
    fontSize: font.size.lg,
    fontWeight: font.weight.bold,
    color: colors.text,
  },
  cells: { flexDirection: 'row', gap: 7 },
  cell: {
    flex: 1,
    height: 26,
    borderRadius: 7,
    backgroundColor: 'rgba(11, 31, 58, 0.8)',
  },
  cellDone: { backgroundColor: colors.accent },
  cellToday: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: 'rgba(245, 158, 11, 0.55)',
  },
  checkIn: {
    alignSelf: 'flex-start',
    minHeight: 36,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
    borderRadius: radius.sm + 2,
    borderWidth: 1,
    borderColor: colors.accentBorder,
  },
  checkInLabel: {
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.bold,
    color: colors.accent,
  },
})
