import { Switch, View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Automation } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Heading, Meta, Screen } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { colors, space } from '@/theme'
import { relativeDay } from '@/lib/relative'

export default function AutomationsScreen() {
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['automations'],
    queryFn: ({ signal }) => api.get<Automation[]>('/v1/automations', signal),
  })

  const toggle = useMutation({
    mutationFn: (automation: Automation) =>
      api.patch<Automation>(`/v1/automations/${automation.id}`, {
        enabled: !automation.enabled,
      }),
    onSuccess: () => void queryClient.invalidateQueries({ queryKey: ['automations'] }),
  })

  const enabled = (query.data ?? []).filter((a) => a.enabled).length

  return (
    <Screen>
      <ScreenHeader
        title="Automations"
        subtitle={query.data ? `${enabled} on` : undefined}
        action={{ icon: 'plus', label: 'New automation', onPress: () => {} }}
      />

      <QueryBoundary
        data={query.data}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'No automations yet',
          body: 'An automation is a standing instruction — write the brief every morning, roll unfinished tasks forward at midnight. Every run is logged.',
        }}
      >
        {(items) => (
          <View style={{ gap: space.md, paddingBottom: space.xxl }}>
            {items.map((automation) => {
              const lastRun = automation.runs[0]
              const failed = lastRun && !lastRun.success

              return (
                <Card
                  key={automation.id}
                  highlight={!!failed}
                  muted={!automation.enabled}
                >
                  <View
                    style={{
                      flexDirection: 'row',
                      alignItems: 'flex-start',
                      gap: space.md,
                    }}
                  >
                    <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                      <Heading>{automation.name}</Heading>
                      <Meta>
                        {automation.trigger.replace(/_/g, ' ').toLowerCase()} →{' '}
                        {automation.action.replace(/_/g, ' ').toLowerCase()}
                      </Meta>
                    </View>
                    <Switch
                      accessibilityLabel={`Turn ${automation.name} ${automation.enabled ? 'off' : 'on'}`}
                      value={automation.enabled}
                      onValueChange={() => toggle.mutate(automation)}
                      trackColor={{ false: 'rgba(11,31,58,0.9)', true: colors.accent }}
                      thumbColor={colors.bg}
                    />
                  </View>

                  {failed ? (
                    <Body>
                      Last run failed{lastRun?.note ? `: ${lastRun.note}` : '.'} It will
                      try again on the next trigger.
                    </Body>
                  ) : null}

                  <Meta>
                    {lastRun
                      ? `Last ran ${relativeDay(lastRun.ranAt)} · ${automation.runs.length} runs`
                      : 'Has not run yet'}
                  </Meta>
                </Card>
              )
            })}

            <Meta>
              Every run is recorded. Nothing touches your data without a log entry.
            </Meta>
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}
