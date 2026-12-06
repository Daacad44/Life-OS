import { View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { Goal } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Heading, Meta, ProgressBar, Screen } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { space } from '@/theme'

export default function GoalsScreen() {
  const query = useQuery({
    queryKey: ['goals'],
    queryFn: ({ signal }) => api.get<Goal[]>('/v1/goals', signal),
  })

  const active = (query.data ?? []).length

  return (
    <Screen>
      <ScreenHeader
        title="Goals"
        subtitle={query.data ? `${active} active` : undefined}
        action={{ icon: 'plus', label: 'Add a goal', onPress: () => {} }}
      />

      <QueryBoundary
        data={query.data}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'No goals yet',
          body: 'A goal gives your tasks somewhere to point. Hagid tracks progress from the work you actually finish, not from a slider you drag.',
        }}
      >
        {(goals) => (
          <View style={{ gap: space.md, paddingBottom: space.xxl }}>
            {goals.map((goal, index) => (
              <Card key={goal.id} highlight={index === 0} muted={index > 0}>
                <View style={styles.titleRow}>
                  <View style={styles.titleText}>
                    <Heading>{goal.title}</Heading>
                    <Meta>{describeTarget(goal)}</Meta>
                  </View>
                  <Meta>{goal.progress}%</Meta>
                </View>

                <ProgressBar value={(goal.progress ?? 0) / 100} accent={index === 0} />

                {goal.description ? (
                  <Body numberOfLines={2}>{goal.description}</Body>
                ) : null}
              </Card>
            ))}
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}

function describeTarget(goal: Goal): string {
  if (!goal.targetDate) return 'No target date'
  const target = new Date(goal.targetDate)
  const days = Math.ceil((target.getTime() - Date.now()) / 86_400_000)
  if (days < 0) return `${Math.abs(days)} days past target`
  if (days === 0) return 'Target is today'
  return `${days} days to target`
}

const styles = {
  titleRow: {
    flexDirection: 'row' as const,
    alignItems: 'flex-start' as const,
    gap: space.md,
  },
  titleText: { flex: 1, minWidth: 0, gap: 3 },
}
