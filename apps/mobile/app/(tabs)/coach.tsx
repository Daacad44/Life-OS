import { useRef, useState } from 'react'
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { CoachMessage } from '@life-os/shared'

import { ApiError, api, apiPostText } from '@/lib/api'
import { Body, Heading, Meta, Screen } from '@/ui'
import { Icon } from '@/ui/Icon'
import { colors, font, radius, space } from '@/theme'

export default function CoachScreen() {
  const queryClient = useQueryClient()
  const scrollRef = useRef<ScrollView>(null)
  const [draft, setDraft] = useState('')
  const [error, setError] = useState<string | null>(null)

  const { data: history, isLoading } = useQuery({
    queryKey: ['coach', 'history'],
    queryFn: ({ signal }) => api.get<CoachMessage[]>('/v1/ai/coach/history', signal),
  })

  const send = useMutation({
    mutationFn: (message: string) => apiPostText('/v1/ai/coach', { message }),
    onMutate: () => setError(null),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['coach', 'history'] })
      // The coach reads the dashboard, and its advice often changes what the
      // day should look like, so Today is refetched rather than left stale.
      void queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (err) =>
      setError(
        err instanceof ApiError ? err.message : 'The coach could not answer just now.',
      ),
  })

  function submit() {
    const message = draft.trim()
    if (!message || send.isPending) return
    setDraft('')
    send.mutate(message)
  }

  const messages = history ?? []

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        keyboardVerticalOffset={90}
        style={styles.fill}
      >
        <View style={styles.header}>
          <Heading>Coach</Heading>
          <Meta>Reads your tasks, goals and habits</Meta>
        </View>

        <ScrollView
          ref={scrollRef}
          style={styles.fill}
          contentContainerStyle={styles.thread}
          showsVerticalScrollIndicator={false}
          onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        >
          {isLoading ? (
            <ActivityIndicator color={colors.accent} style={{ marginTop: space.xxl }} />
          ) : messages.length === 0 ? (
            <View style={styles.empty}>
              <Heading>Ask about your week</Heading>
              <Body style={{ textAlign: 'center' }}>
                The coach can see what is open, what is overdue and how your habits are
                going. Ask it what to do first, or why something keeps slipping.
              </Body>
            </View>
          ) : (
            messages.map((message) => <Bubble key={message.id} message={message} />)
          )}

          {send.isPending ? (
            <View style={[styles.bubble, styles.bubbleCoach]}>
              <ActivityIndicator color={colors.accent} size="small" />
            </View>
          ) : null}

          {error ? <Text style={styles.error}>{error}</Text> : null}
        </ScrollView>

        <View style={styles.composer}>
          <TextInput
            accessibilityLabel="Ask Hagid"
            value={draft}
            onChangeText={setDraft}
            placeholder="Ask about your week…"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            multiline
            onSubmitEditing={submit}
            editable={!send.isPending}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Send message"
            onPress={submit}
            disabled={send.isPending || draft.trim().length === 0}
            style={({ pressed }) => [
              styles.sendButton,
              (send.isPending || draft.trim().length === 0) && { opacity: 0.4 },
              pressed && { opacity: 0.8 },
            ]}
          >
            <Icon name="send" size={17} color={colors.onAccent} />
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  )
}

function Bubble({ message }: { message: CoachMessage }) {
  const mine = message.role === 'USER'
  return (
    <View style={[styles.bubble, mine ? styles.bubbleMine : styles.bubbleCoach]}>
      <Text style={[styles.bubbleText, mine && { color: colors.onAccent }]}>
        {message.content}
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  header: { paddingTop: space.lg, paddingBottom: space.lg, gap: space.xs },
  thread: { gap: space.md, paddingBottom: space.lg, flexGrow: 1 },
  empty: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
  },

  bubble: {
    borderRadius: radius.xl,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    maxWidth: '88%',
  },
  bubbleMine: { alignSelf: 'flex-end', backgroundColor: colors.accent },
  bubbleCoach: { alignSelf: 'flex-start', backgroundColor: colors.surface },
  bubbleText: {
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    lineHeight: 21,
    color: colors.text,
  },

  error: {
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.semibold,
    color: colors.danger,
    textAlign: 'center',
  },

  composer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: space.sm,
    paddingVertical: space.md,
    paddingBottom: space.xl,
  },
  input: {
    flex: 1,
    minHeight: 48,
    maxHeight: 120,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    paddingTop: space.md,
    paddingBottom: space.md,
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    color: colors.text,
  },
  sendButton: {
    width: 48,
    height: 48,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
})
