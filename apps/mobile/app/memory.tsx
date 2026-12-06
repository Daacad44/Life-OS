import { View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { MemoryItem } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Meta, Screen } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { ListRow } from '@/ui/Rows'
import { Icon } from '@/ui/Icon'
import { space } from '@/theme'
import { relativeDay } from '@/lib/relative'
import { Pressable } from 'react-native'

export default function MemoryScreen() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['memory'],
    queryFn: ({ signal }) => api.get<MemoryItem[]>('/v1/memory', signal),
  })

  const forget = useMutation({
    mutationFn: (id: string) => api.delete(`/v1/memory/${id}`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['memory'] }),
  })

  return (
    <Screen>
      <ScreenHeader
        title="What Hagid remembers"
        subtitle={query.data ? `${query.data.length} items` : undefined}
      />

      <QueryBoundary
        data={query.data}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'Nothing remembered yet',
          body: 'As you talk to the coach it keeps the durable things — how you work, what you are building — so you do not have to repeat them.',
        }}
      >
        {(items) => (
          <View style={{ gap: space.md, paddingBottom: space.xxl }}>
            <Card muted>
              <Body>
                Everything here came from your own conversations. Delete anything you
                would rather Hagid did not carry forward.
              </Body>
            </Card>

            {items.map((item) => (
              <ListRow
                key={item.id}
                title={item.content}
                subtitle={relativeDay(item.createdAt)}
                right={
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel="Forget this"
                    onPress={() => forget.mutate(item.id)}
                    hitSlop={10}
                  >
                    <Icon name="plus" size={16} />
                  </Pressable>
                }
              />
            ))}

            <Meta>
              Deleting is permanent — the coach will not have it in the next conversation.
            </Meta>
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}
