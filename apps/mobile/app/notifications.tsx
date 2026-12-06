import { View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Notification } from '@life-os/shared'

import { api } from '@/lib/api'
import { Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { ListRow } from '@/ui/Rows'
import { space } from '@/theme'
import { relativeDay } from '@/lib/relative'

export default function NotificationsScreen() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['notifications'],
    queryFn: ({ signal }) => api.get<Notification[]>('/v1/notifications', signal),
  })

  const markRead = useMutation({
    mutationFn: (id: string) => api.patch(`/v1/notifications/${id}/read`),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const markAllRead = useMutation({
    mutationFn: () => api.patch('/v1/notifications/read-all'),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['notifications'] }),
  })

  const unread = (query.data ?? []).filter((n) => !n.read)
  const read = (query.data ?? []).filter((n) => n.read)

  return (
    <Screen>
      <ScreenHeader
        title="Notifications"
        subtitle={query.data ? `${unread.length} unread` : undefined}
        action={
          unread.length > 0
            ? {
                icon: 'check',
                label: 'Mark all read',
                onPress: () => markAllRead.mutate(),
                primary: false,
              }
            : undefined
        }
      />

      <QueryBoundary
        data={query.data}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'Nothing waiting',
          body: 'Hagid only notifies you when something needs a decision — a day that is overcommitted, an automation that failed. Not for every task you add.',
        }}
      >
        {() => (
          <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
            {unread.length > 0 ? (
              <View style={{ gap: space.md }}>
                <SectionLabel accent>Needs you</SectionLabel>
                {unread.map((item) => (
                  <ListRow
                    key={item.id}
                    title={item.title}
                    subtitle={`${item.body} · ${relativeDay(item.createdAt)}`}
                    flagged
                    onPress={() => markRead.mutate(item.id)}
                  />
                ))}
              </View>
            ) : null}

            {read.length > 0 ? (
              <View style={{ gap: space.md }}>
                <SectionLabel>Earlier</SectionLabel>
                {read.slice(0, 15).map((item) => (
                  <ListRow
                    key={item.id}
                    title={item.title}
                    subtitle={relativeDay(item.createdAt)}
                  />
                ))}
              </View>
            ) : null}

            <Meta>Quiet hours and per-type preferences live in Settings.</Meta>
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}
