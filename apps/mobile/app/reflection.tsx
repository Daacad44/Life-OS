import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { Reflection } from '@life-os/shared'

import { ApiError, api } from '@/lib/api'
import { Body, Button, Card, Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { colors, font, radius, space } from '@/theme'
import { relativeDay } from '@/lib/relative'

export default function ReflectionScreen() {
  const queryClient = useQueryClient()
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState<string | null>(null)

  const prompt = useQuery({
    queryKey: ['reflections', 'prompt'],
    queryFn: ({ signal }) =>
      api.get<{ prompt: string }>('/v1/reflections/prompt', signal),
  })

  const history = useQuery({
    queryKey: ['reflections'],
    queryFn: ({ signal }) => api.get<Reflection[]>('/v1/reflections', signal),
  })

  const save = useMutation({
    mutationFn: (content: string) =>
      api.post<Reflection>('/v1/reflections', {
        period: 'daily',
        prompt: prompt.data?.prompt ?? 'How did today go?',
        content,
      }),
    onSuccess: () => {
      setAnswer('')
      setError(null)
      void queryClient.invalidateQueries({ queryKey: ['reflections'] })
    },
    onError: (err) =>
      setError(err instanceof ApiError ? err.message : 'Could not save your entry.'),
  })

  return (
    <Screen>
      <ScreenHeader
        title="Reflection"
        subtitle={history.data ? `${history.data.length} entries` : undefined}
      />

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={{ gap: space.lg, paddingBottom: space.xxl }}>
          <Card highlight>
            <SectionLabel accent>Tonight&apos;s question</SectionLabel>
            <Text style={styles.prompt}>
              {prompt.isLoading
                ? 'Working out what to ask…'
                : (prompt.data?.prompt ??
                  'What went well today, and what got in the way?')}
            </Text>
            <Meta>Drawn from today&apos;s work, not a generic prompt.</Meta>
          </Card>

          <View style={styles.editor}>
            <TextInput
              accessibilityLabel="Your answer"
              value={answer}
              onChangeText={setAnswer}
              placeholder="Write as much or as little as you want…"
              placeholderTextColor={colors.textFaint}
              style={styles.input}
              multiline
              textAlignVertical="top"
            />
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Button
            label="Save tonight's entry"
            onPress={() => save.mutate(answer.trim())}
            loading={save.isPending}
            disabled={answer.trim().length === 0}
            full
          />

          {history.data && history.data.length > 0 ? (
            <View style={{ gap: space.md, paddingTop: space.lg }}>
              <SectionLabel>Earlier</SectionLabel>
              {history.data.slice(0, 5).map((entry) => (
                <Card key={entry.id} muted>
                  <Meta>{relativeDay(entry.createdAt)}</Meta>
                  <Body numberOfLines={3}>{entry.content}</Body>
                </Card>
              ))}
            </View>
          ) : null}
        </View>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  prompt: {
    fontFamily: font.family,
    fontSize: font.size.xl,
    fontWeight: font.weight.bold,
    lineHeight: 24,
    letterSpacing: -0.25,
    color: colors.text,
  },
  editor: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.xl,
    padding: space.lg,
  },
  input: {
    minHeight: 150,
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    lineHeight: 22,
    color: colors.text,
  },
  error: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.semibold,
    color: colors.danger,
  },
})
