import { View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { Note } from '@life-os/shared'

import { api } from '@/lib/api'
import { Body, Card, Heading, Meta, Screen } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { space } from '@/theme'
import { relativeDay } from '@/lib/relative'

export default function NotesScreen() {
  const query = useQuery({
    queryKey: ['notes'],
    queryFn: ({ signal }) => api.get<Note[]>('/v1/notes', signal),
  })

  return (
    <Screen>
      <ScreenHeader
        title="Notes"
        subtitle={
          query.data ? `${query.data.length} notes · searchable by meaning` : undefined
        }
        action={{ icon: 'plus', label: 'New note', onPress: () => {} }}
      />

      <QueryBoundary
        data={query.data}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'No notes yet',
          body: 'Notes are indexed by meaning, not just words, so the coach can find the one about a problem you solved months ago.',
        }}
      >
        {(notes) => (
          <View style={{ gap: space.md, paddingBottom: space.xxl }}>
            {notes.map((note, index) => (
              <Card key={note.id} highlight={index === 0} muted={index > 0}>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'flex-start',
                    gap: space.md,
                  }}
                >
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <Heading numberOfLines={2}>{note.title}</Heading>
                  </View>
                  <Meta>{relativeDay(note.updatedAt)}</Meta>
                </View>

                <Body numberOfLines={index === 0 ? 4 : 2}>{note.content}</Body>

                {note.tags.length > 0 ? (
                  <Meta>{note.tags.map((tag) => `#${tag}`).join('  ')}</Meta>
                ) : null}
              </Card>
            ))}
          </View>
        )}
      </QueryBoundary>
    </Screen>
  )
}
