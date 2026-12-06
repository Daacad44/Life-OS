import { View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Recommendation } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Button, Card, Meta, Screen } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { space } from '@/theme'

export default function RecommendationsScreen() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['recommendations'],
    queryFn: ({ signal }) => api.get<Recommendation[]>('/v1/recommendations', signal),
  })

  const respond = useMutation({
    mutationFn: ({ id, action }: { id: string; action: 'accept' | 'dismiss' }) =>
      api.post(`/v1/recommendations/${id}/${action}`),
    onSuccess: () =>
      void queryClient.invalidateQueries({ queryKey: ['recommendations'] }),
  })

  const open = (query.data ?? []).filter((r) => r.status === 'ACTIVE')

  return (
    <Screen>
      <ScreenHeader
        title="Suggestions"
        subtitle={query.data ? `${open.length} open` : undefined}
      />

      <QueryBoundary
        data={open}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'Nothing to suggest',
          body: 'Suggestions come from patterns across your tasks, habits and calendar. Hagid stays quiet until it has something worth your attention.',
        }}
      >
        {(items) => (
          <View style={{ gap: space.md, paddingBottom: space.xxl }}>
            {items.map((item, index) => (
              <Card key={item.id} highlight={index === 0} muted={index > 0}>
                <Meta>{item.type.replace(/_/g, ' ').toLowerCase()}</Meta>
                <Body>{item.content}</Body>
                <View style={{ flexDirection: 'row', gap: space.sm }}>
                  <Button
                    label="Do it"
                    onPress={() => respond.mutate({ id: item.id, action: 'accept' })}
                    variant={index === 0 ? 'primary' : 'secondary'}
                  />
                  <Button
                    label="Dismiss"
                    variant="ghost"
                    onPress={() => respond.mutate({ id: item.id, action: 'dismiss' })}
                  />
                </View>
              </Card>
            ))}

            <Meta>Dismissing teaches Hagid what you do not want to hear about.</Meta>
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}
