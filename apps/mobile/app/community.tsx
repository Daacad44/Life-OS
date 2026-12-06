import { View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { CommunityPost, Connection } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Heading, Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { ListRow } from '@/ui/Rows'
import { space } from '@/theme'
import { relativeDay } from '@/lib/relative'

export default function CommunityScreen() {
  const connections = useQuery({
    queryKey: ['community', 'connections'],
    queryFn: ({ signal }) => api.get<Connection[]>('/v1/community/connections', signal),
  })

  const feed = useQuery({
    queryKey: ['community', 'feed'],
    queryFn: ({ signal }) => api.get<CommunityPost[]>('/v1/community/feed', signal),
  })

  const accepted = (connections.data ?? []).filter((c) => c.status === 'ACCEPTED')
  const pending = (connections.data ?? []).filter(
    (c) => c.status === 'PENDING' && c.direction === 'received',
  )

  return (
    <Screen>
      <ScreenHeader
        title="Community"
        subtitle={connections.data ? `${accepted.length} partners` : undefined}
        action={{ icon: 'plus', label: 'Invite someone', onPress: () => {} }}
      />

      <QueryBoundary
        data={connections.data}
        isLoading={connections.isLoading}
        error={connections.error}
        refetch={() => void connections.refetch()}
        empty={{
          title: 'Community is off',
          body: 'Nothing is shared by default, and nothing becomes visible until you pick a goal and say who can see it. Invite someone when you want that.',
        }}
      >
        {() => (
          <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
            <Card muted>
              <Heading>You choose what shows</Heading>
              <Body>
                Each shared goal carries its own visibility. A goal set to private stays
                out of every feed, including your partners&apos;.
              </Body>
            </Card>

            {pending.length > 0 ? (
              <View style={{ gap: space.md }}>
                <SectionLabel accent>Waiting on you</SectionLabel>
                {pending.map((connection) => (
                  <ListRow
                    key={connection.id}
                    title={connection.partnerName ?? connection.partnerEmail}
                    subtitle="Wants to be an accountability partner"
                    flagged
                  />
                ))}
              </View>
            ) : null}

            {accepted.length > 0 ? (
              <View style={{ gap: space.md }}>
                <SectionLabel>Partners</SectionLabel>
                {accepted.map((connection) => (
                  <ListRow
                    key={connection.id}
                    title={connection.partnerName ?? connection.partnerEmail}
                    subtitle={`Connected ${relativeDay(connection.createdAt)}`}
                  />
                ))}
              </View>
            ) : null}

            {feed.data && feed.data.length > 0 ? (
              <View style={{ gap: space.md }}>
                <SectionLabel>Shared with you</SectionLabel>
                {feed.data.map((post) => (
                  <Card key={post.id} muted>
                    <Meta>
                      {post.authorName ?? 'A partner'} · {relativeDay(post.createdAt)}
                    </Meta>
                    <Body>{post.content}</Body>
                  </Card>
                ))}
              </View>
            ) : null}
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}
