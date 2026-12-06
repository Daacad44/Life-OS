import { View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { CareerOverview } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Heading, Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { BarRow, Checkbox, ListRow } from '@/ui/Rows'
import { space } from '@/theme'

/** The API stores skill level 0–5. */
const MAX_LEVEL = 5

export default function CareerScreen() {
  const query = useQuery({
    queryKey: ['career'],
    queryFn: ({ signal }) => api.get<CareerOverview>('/v1/career/overview', signal),
  })

  const data = query.data
  const hasAnything =
    !!data &&
    (data.careerGoals.length > 0 || data.skills.length > 0 || data.milestones.length > 0)

  return (
    <Screen>
      <ScreenHeader
        title="Career"
        subtitle={data?.careerGoals[0]?.targetRole ?? undefined}
      />

      <QueryBoundary
        data={hasAnything ? [data] : []}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'Nothing mapped yet',
          body: 'Name where you are heading and the skills it needs. Hagid then shows which one is actually holding up the next milestone.',
        }}
      >
        {([overview]) => {
          if (!overview) return null

          const nextMilestone = overview.milestones.find((m) => !m.done)
          const weakest = [...overview.skills].sort((a, b) => a.level - b.level)[0]

          return (
            <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
              {overview.careerGoals[0] ? (
                <Card highlight>
                  <SectionLabel accent>Where you are heading</SectionLabel>
                  <Heading>{overview.careerGoals[0].title}</Heading>
                  {overview.careerGoals[0].description ? (
                    <Body>{overview.careerGoals[0].description}</Body>
                  ) : null}
                </Card>
              ) : null}

              {overview.skills.length > 0 ? (
                <View style={{ gap: space.md }}>
                  <SectionLabel>Skills</SectionLabel>
                  {overview.skills.map((skill) => (
                    <BarRow
                      key={skill.id}
                      label={skill.name}
                      value={`${skill.level}/${MAX_LEVEL}`}
                      fraction={skill.level / MAX_LEVEL}
                      accent={skill.id === weakest?.id}
                    />
                  ))}
                  {weakest && nextMilestone ? (
                    <Meta>
                      {weakest.name} is your thinnest skill, and {nextMilestone.title} is
                      the next thing waiting on it.
                    </Meta>
                  ) : null}
                </View>
              ) : null}

              {overview.milestones.length > 0 ? (
                <View style={{ gap: space.md }}>
                  <SectionLabel>Milestones</SectionLabel>
                  {overview.milestones.map((milestone) => (
                    <ListRow
                      key={milestone.id}
                      title={milestone.title}
                      done={milestone.done}
                      flagged={milestone.id === nextMilestone?.id}
                      left={<Checkbox done={milestone.done} />}
                    />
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
