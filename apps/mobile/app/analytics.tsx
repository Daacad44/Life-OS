import { ActivityIndicator, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { AnalyticsInsights, AnalyticsOverview } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Heading, Screen, SectionLabel, StatTile } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { BarRow } from '@/ui/Rows'
import { colors, space } from '@/theme'
import { formatDuration } from '@/lib/datetime'

export default function AnalyticsScreen() {
  const overview = useQuery({
    queryKey: ['analytics', 'overview'],
    queryFn: ({ signal }) => api.get<AnalyticsOverview>('/v1/analytics/overview', signal),
  })

  const insights = useQuery({
    queryKey: ['analytics', 'insights'],
    queryFn: ({ signal }) => api.get<AnalyticsInsights>('/v1/analytics/insights', signal),
    // The insight call costs an AI request, so it is not refetched on focus.
    staleTime: 15 * 60_000,
  })

  return (
    <Screen>
      <ScreenHeader
        title="Analytics"
        subtitle={overview.data ? `Last ${overview.data.range}` : undefined}
      />

      <QueryBoundary
        data={overview.data ? [overview.data] : undefined}
        isLoading={overview.isLoading}
        error={overview.error}
        refetch={() => void overview.refetch()}
        empty={{
          title: 'Not enough history yet',
          body: 'Analytics compares what you planned against what you did. It needs a week or so of real work before it says anything useful.',
        }}
      >
        {([data]) => {
          if (!data) return null

          const maxHabit = Math.max(1, ...data.habits.map((h) => h.expected))

          return (
            <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
              <View style={{ flexDirection: 'row', gap: space.md }}>
                <StatTile value={String(data.tasksCompleted)} label="Tasks done" />
                <StatTile
                  value={`${Math.round(data.taskCompletionRate * 100)}%`}
                  label="Completion rate"
                />
              </View>

              <View style={{ flexDirection: 'row', gap: space.md }}>
                <StatTile value={formatDuration(data.focusMinutes)} label="Focused" />
                <StatTile value={String(data.focusSessions)} label="Sessions" />
              </View>

              {data.habits.length > 0 ? (
                <View style={{ gap: space.md }}>
                  <SectionLabel>Habits kept</SectionLabel>
                  {data.habits.map((habit) => (
                    <BarRow
                      key={habit.title}
                      label={habit.title}
                      value={`${habit.checkins}/${habit.expected}`}
                      fraction={habit.checkins / Math.max(1, habit.expected)}
                      accent={habit.checkins / Math.max(1, habit.expected) >= 0.8}
                    />
                  ))}
                </View>
              ) : null}

              {data.goals.length > 0 ? (
                <View style={{ gap: space.md }}>
                  <SectionLabel>Goal progress</SectionLabel>
                  {data.goals.map((goal) => (
                    <BarRow
                      key={goal.title}
                      label={goal.title}
                      value={`${goal.progress}%`}
                      fraction={goal.progress / 100}
                    />
                  ))}
                </View>
              ) : null}

              <Card highlight>
                <Heading>What this says</Heading>
                {insights.isLoading ? (
                  <ActivityIndicator color={colors.accent} />
                ) : insights.data && insights.data.insights.length > 0 ? (
                  insights.data.insights.map((line, index) => (
                    <Body key={`${index}-${line.slice(0, 12)}`}>{line}</Body>
                  ))
                ) : (
                  <Body>
                    Nothing stands out yet. Patterns need a few weeks before they mean
                    anything.
                  </Body>
                )}
              </Card>

              <Body>
                {maxHabit > 0
                  ? 'Numbers describe the past. The coach is the place to ask what to change.'
                  : ''}
              </Body>
            </View>
          )
        }}
      </QueryBoundary>
    </Screen>
  )
}
