import { View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { HealthTrendsResponse } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Heading, Meta, Screen, SectionLabel, StatTile } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { BarRow } from '@/ui/Rows'
import { space } from '@/theme'

/** Readable names for the metric codes the API stores. */
const METRIC_LABELS: Record<string, string> = {
  SLEEP: 'Sleep',
  WATER: 'Water',
  EXERCISE: 'Exercise',
  MOOD: 'Mood',
  WEIGHT: 'Weight',
}

export default function HealthScreen() {
  const query = useQuery({
    queryKey: ['health', 'trends'],
    queryFn: ({ signal }) =>
      api.get<HealthTrendsResponse>('/v1/health-metrics/trends', signal),
  })

  const trends = query.data?.trends ?? []

  return (
    <Screen>
      <ScreenHeader
        title="Health"
        subtitle="Sleep, energy and movement"
        action={{ icon: 'plus', label: 'Log today', onPress: () => {} }}
      />

      <QueryBoundary
        data={trends}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'Nothing logged yet',
          body: 'Log sleep and energy for a week or two and Hagid can show you how they line up with the days you actually get work done.',
        }}
      >
        {(items) => (
          <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
            {items.map((trend) => {
              const points = trend.points
              const latest = points.at(-1)?.value ?? 0
              const average =
                points.length > 0
                  ? points.reduce((sum, p) => sum + p.value, 0) / points.length
                  : 0
              const peak = Math.max(1, ...points.map((p) => p.value))

              return (
                <View key={trend.type} style={{ gap: space.md }}>
                  <SectionLabel>{METRIC_LABELS[trend.type] ?? trend.type}</SectionLabel>

                  <View style={{ flexDirection: 'row', gap: space.md }}>
                    <StatTile value={round(latest)} label="Latest" />
                    <StatTile
                      value={round(average)}
                      label={`${points.length}-day average`}
                    />
                  </View>

                  {points.slice(-7).map((point) => (
                    <BarRow
                      key={point.date}
                      label={point.date.slice(5, 10)}
                      value={round(point.value)}
                      fraction={point.value / peak}
                      accent={point.value >= average}
                    />
                  ))}
                </View>
              )
            })}

            {query.data && query.data.insights.length > 0 ? (
              <Card highlight>
                <Heading>What this suggests</Heading>
                {query.data.insights.map((line, index) => (
                  <Body key={`${index}-${line.slice(0, 12)}`}>{line}</Body>
                ))}
              </Card>
            ) : null}

            <Meta>
              Hagid tracks patterns, not diagnoses. Nothing here is medical advice.
            </Meta>
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}

function round(value: number): string {
  return Number.isInteger(value) ? String(value) : value.toFixed(1)
}
