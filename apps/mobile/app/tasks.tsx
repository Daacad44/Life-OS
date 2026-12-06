import { useMemo } from 'react'
import { View } from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Task } from '@life-os/shared'

import { api } from '@/lib/api'
import { useAuth } from '@/features/auth/AuthContext'
import { Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { Checkbox, ListRow } from '@/ui/Rows'
import { space } from '@/theme'
import { localDateKey, timeLabel } from '@/lib/datetime'

export default function TasksScreen() {
  const { user } = useAuth()
  const timezone = user?.timezone ?? 'UTC'
  const queryClient = useQueryClient()

  const query = useQuery({
    queryKey: ['tasks'],
    queryFn: ({ signal }) => api.get<Task[]>('/v1/tasks', signal),
  })

  const toggle = useMutation({
    mutationFn: (task: Task) =>
      api.patch<Task>(`/v1/tasks/${task.id}`, {
        status: task.status === 'DONE' ? 'TODO' : 'DONE',
      }),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['tasks'] })
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })

  const groups = useMemo(
    () => groupTasks(query.data ?? [], timezone),
    [query.data, timezone],
  )
  const open = (query.data ?? []).filter((t) => t.status !== 'DONE').length

  return (
    <Screen>
      <ScreenHeader
        title="Tasks"
        subtitle={query.data ? `${open} open` : undefined}
        action={{ icon: 'plus', label: 'Add a task', onPress: () => {} }}
      />

      <QueryBoundary
        data={query.data}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'No tasks yet',
          body: 'Tasks are what the planner and the coach work from. Add the first one and Hagid can start placing it.',
        }}
      >
        {() => (
          <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
            {groups.map((group) =>
              group.tasks.length === 0 ? null : (
                <View key={group.title} style={{ gap: space.md }}>
                  <SectionLabel accent={group.urgent}>
                    {group.title} · {group.tasks.length}
                  </SectionLabel>
                  {group.tasks.map((task) => (
                    <ListRow
                      key={task.id}
                      title={task.title}
                      subtitle={describe(task, timezone)}
                      flagged={group.urgent}
                      done={task.status === 'DONE'}
                      left={
                        <Checkbox
                          done={task.status === 'DONE'}
                          onPress={() => toggle.mutate(task)}
                        />
                      }
                    />
                  ))}
                </View>
              ),
            )}
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}

/* ------------------------------------------------------------------ Helpers */

type Group = { title: string; urgent: boolean; tasks: Task[] }

/**
 * Tasks grouped by when they are due rather than listed flat.
 *
 * A flat list makes every task look equally urgent, which is how things that
 * matter get lost among things that do not.
 */
function groupTasks(tasks: Task[], timezone: string): Group[] {
  const today = localDateKey(new Date(), timezone)
  const open = tasks.filter((t) => t.status !== 'DONE')

  const overdue = open.filter(
    (t) => t.dueDate && localDateKey(new Date(t.dueDate), timezone) < today,
  )
  const dueToday = open.filter(
    (t) => t.dueDate && localDateKey(new Date(t.dueDate), timezone) === today,
  )
  const later = open.filter(
    (t) => t.dueDate && localDateKey(new Date(t.dueDate), timezone) > today,
  )
  const undated = open.filter((t) => !t.dueDate)
  const done = tasks.filter((t) => t.status === 'DONE').slice(0, 5)

  return [
    { title: 'Overdue', urgent: true, tasks: overdue },
    { title: 'Today', urgent: false, tasks: dueToday },
    { title: 'Later', urgent: false, tasks: later },
    { title: 'No date', urgent: false, tasks: undated },
    { title: 'Recently done', urgent: false, tasks: done },
  ]
}

function describe(task: Task, timezone: string): string {
  const parts: string[] = []
  if (task.dueDate) parts.push(timeLabel(new Date(task.dueDate), timezone))
  if (task.priority === 'HIGH') parts.push('high priority')
  return parts.join(' · ') || 'No time set'
}
