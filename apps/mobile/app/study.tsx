import { View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { Subject } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Heading, Meta, ProgressBar, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { space } from '@/theme'

/** Past this, a subject is fading rather than resting. */
const STALE_DAYS = 10

export default function StudyScreen() {
  const query = useQuery({
    queryKey: ['study', 'subjects'],
    queryFn: ({ signal }) => api.get<Subject[]>('/v1/study/subjects', signal),
  })

  const stale = (query.data ?? []).filter((s) => daysSinceStudied(s) > STALE_DAYS)

  return (
    <Screen>
      <ScreenHeader
        title="Study"
        subtitle={query.data ? `${query.data.length} subjects` : undefined}
        action={{ icon: 'plus', label: 'Add a subject', onPress: () => {} }}
      />

      <QueryBoundary
        data={query.data}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'No subjects yet',
          body: 'Add what you are learning and Hagid will tell you when a subject is going cold — before you have to relearn it rather than review it.',
        }}
      >
        {(subjects) => (
          <View style={{ gap: space.md, paddingBottom: space.xxl }}>
            {stale.length > 0 ? (
              <Card highlight>
                <Heading>
                  {stale.length === 1
                    ? `${stale[0]!.title} is going cold.`
                    : `${stale.length} subjects are going cold.`}
                </Heading>
                <Body>
                  Reviewed now, what you learned holds. Another week and you will be
                  relearning it from the start.
                </Body>
              </Card>
            ) : null}

            <SectionLabel>Subjects</SectionLabel>

            {subjects.map((subject) => {
              const days = daysSinceStudied(subject)
              const fading = days > STALE_DAYS
              const next = subject.studySessions
                .filter((s) => !s.done)
                .sort((a, b) => Date.parse(a.scheduledAt) - Date.parse(b.scheduledAt))[0]

              return (
                <Card key={subject.id} muted>
                  <View
                    style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}
                  >
                    <View style={{ flex: 1, minWidth: 0 }}>
                      <Heading numberOfLines={1}>{subject.title}</Heading>
                    </View>
                    <Meta>{fading ? 'Fading' : 'Holding'}</Meta>
                  </View>

                  <ProgressBar value={subject.progress / 100} accent={fading} />

                  <Meta>
                    {subject.progress}% ·{' '}
                    {next
                      ? `next session ${next.scheduledAt.slice(0, 10)}`
                      : 'nothing scheduled'}
                  </Meta>
                </Card>
              )
            })}
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}

function daysSinceStudied(subject: Subject): number {
  const done = subject.studySessions.filter((s) => s.done)
  if (done.length === 0) return Number.POSITIVE_INFINITY

  const latest = Math.max(...done.map((s) => Date.parse(s.scheduledAt)))
  return Math.floor((Date.now() - latest) / 86_400_000)
}
