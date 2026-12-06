import { View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { WeeklyReview } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Button, Card, Heading, Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { ListRow } from '@/ui/Rows'
import { space } from '@/theme'

export default function ReviewScreen() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['reviews'],
    queryFn: ({ signal }) => api.get<WeeklyReview[]>('/v1/reviews', signal),
  })

  const generate = useMutation({
    mutationFn: () => api.post<WeeklyReview>('/v1/reviews/weekly/generate'),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['reviews'] }),
  })

  const latest = query.data?.[0]

  return (
    <Screen>
      <ScreenHeader
        title="Weekly review"
        subtitle={latest ? `Week of ${latest.weekStart.slice(0, 10)}` : undefined}
      />

      <QueryBoundary
        data={query.data}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'No review yet',
          body: 'A weekly review reads what you actually did and tells you where the week went. It is worth more after a few days of real data.',
          action: { label: 'Write this week', onPress: () => generate.mutate() },
        }}
      >
        {(reviews) => {
          const current = reviews[0]
          if (!current) return null

          return (
            <View style={{ gap: space.lg, paddingBottom: space.xxl }}>
              <Card highlight>
                <SectionLabel accent>The honest version</SectionLabel>
                <Body>{current.summary}</Body>
              </Card>

              {current.wins.length > 0 ? (
                <View style={{ gap: space.md }}>
                  <SectionLabel>What went well</SectionLabel>
                  {current.wins.map((win, index) => (
                    <ListRow key={`${index}-${win.slice(0, 12)}`} title={win} />
                  ))}
                </View>
              ) : null}

              {current.focusAreas.length > 0 ? (
                <View style={{ gap: space.md }}>
                  <SectionLabel accent>What slipped</SectionLabel>
                  {current.focusAreas.map((area, index) => (
                    <ListRow key={`${index}-${area.slice(0, 12)}`} title={area} flagged />
                  ))}
                </View>
              ) : null}

              {current.nextWeekPlan ? (
                <Card muted>
                  <Heading>One change for next week</Heading>
                  <Body>{current.nextWeekPlan}</Body>
                </Card>
              ) : null}

              <Button
                label="Rewrite this week"
                variant="secondary"
                onPress={() => generate.mutate()}
                loading={generate.isPending}
                full
              />

              {reviews.length > 1 ? (
                <View style={{ gap: space.md, paddingTop: space.lg }}>
                  <SectionLabel>Earlier weeks</SectionLabel>
                  {reviews.slice(1, 5).map((review) => (
                    <Card key={review.id} muted>
                      <Meta>Week of {review.weekStart.slice(0, 10)}</Meta>
                      <Body numberOfLines={2}>{review.summary}</Body>
                    </Card>
                  ))}
                </View>
              ) : null}
            </View>
          )
        }}
      </QueryBoundary>
    </Screen>
  )
}
