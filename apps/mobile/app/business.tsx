import { View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { Client, Project } from '@life-os/shared'

import { api } from '@/lib/api'
import { Card, Heading, Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { Badge, Body } from '@/ui'
import { ListRow } from '@/ui/Rows'
import { space } from '@/theme'
import { relativeDay } from '@/lib/relative'

export default function BusinessScreen() {
  const projects = useQuery({
    queryKey: ['business', 'projects'],
    queryFn: ({ signal }) => api.get<Project[]>('/v1/business/projects', signal),
  })

  const clients = useQuery({
    queryKey: ['business', 'clients'],
    queryFn: ({ signal }) => api.get<Client[]>('/v1/business/clients', signal),
  })

  const active = (projects.data ?? []).filter((p) => p.status === 'ACTIVE')

  return (
    <Screen>
      <ScreenHeader
        title="Business"
        subtitle={
          projects.data
            ? `${active.length} active · ${clients.data?.length ?? 0} clients`
            : undefined
        }
        action={{ icon: 'plus', label: 'Add a project', onPress: () => {} }}
      />

      <QueryBoundary
        data={projects.data}
        isLoading={projects.isLoading}
        error={projects.error}
        refetch={() => void projects.refetch()}
        empty={{
          title: 'No projects yet',
          body: 'Projects are what your focus hours get attributed to, which is how Hagid can tell you where your week actually went.',
        }}
      >
        {(items) => (
          <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
            <View style={{ gap: space.md }}>
              <SectionLabel>Projects</SectionLabel>
              {items.map((project, index) => (
                <Card
                  key={project.id}
                  highlight={index === 0 && project.status === 'ACTIVE'}
                  muted={index > 0}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: space.md,
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                      <Heading numberOfLines={1}>{project.name}</Heading>
                      <Meta>Updated {relativeDay(project.updatedAt)}</Meta>
                    </View>
                    <Badge tone={project.status === 'ACTIVE' ? 'accent' : 'neutral'}>
                      {project.status.toLowerCase()}
                    </Badge>
                  </View>
                </Card>
              ))}
            </View>

            {clients.data && clients.data.length > 0 ? (
              <View style={{ gap: space.md }}>
                <SectionLabel>Clients</SectionLabel>
                {clients.data.map((client) => (
                  <ListRow
                    key={client.id}
                    title={client.name}
                    subtitle={client.details ?? 'No details'}
                  />
                ))}
              </View>
            ) : (
              <Body>
                No clients recorded. Adding them lets Hagid separate paid work from your
                own products when it reports where the week went.
              </Body>
            )}
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}
