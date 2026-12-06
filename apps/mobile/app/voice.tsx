import { useState } from 'react'
import { StyleSheet, Text, TextInput, View } from 'react-native'
import { useMutation } from '@tanstack/react-query'

import { ApiError, api } from '@/lib/api'
import { Body, Button, Card, Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { colors, font, radius, space } from '@/theme'

type VoiceResult = { action: string; message: string }

/**
 * Voice, typed for now.
 *
 * The backend takes a transcript and decides what to do with it. On-device
 * speech recognition needs a native module and a store privacy declaration, so
 * this ships as the text path first: the command routing is the hard part and
 * it is the same either way. The microphone is a later change to this screen
 * alone, not to the API.
 */
export default function VoiceScreen() {
  const [command, setCommand] = useState('')

  const run = useMutation({
    mutationFn: (text: string) =>
      api.post<VoiceResult>('/v1/voice/command', { command: text }),
  })

  return (
    <Screen>
      <ScreenHeader title="Voice" subtitle="Say what you want, in Somali or English" />

      <View style={{ gap: space.lg, paddingBottom: space.xxl }}>
        <Card muted>
          <SectionLabel>Try something like</SectionLabel>
          <Body>&ldquo;Berri subaxnimo 8:30 ii qorsheey password-ka Postgres&rdquo;</Body>
          <Body>&ldquo;Add a task to call the bank on Thursday&rdquo;</Body>
        </Card>

        <View style={styles.field}>
          <TextInput
            accessibilityLabel="Your command"
            value={command}
            onChangeText={setCommand}
            placeholder="Type a command…"
            placeholderTextColor={colors.textFaint}
            style={styles.input}
            multiline
            textAlignVertical="top"
          />
        </View>

        <Button
          label="Run it"
          onPress={() => run.mutate(command.trim())}
          loading={run.isPending}
          disabled={command.trim().length === 0}
          full
        />

        {run.error ? (
          <Text style={styles.error}>
            {run.error instanceof ApiError
              ? run.error.message
              : 'Hagid could not work out what to do with that.'}
          </Text>
        ) : null}

        {run.data ? (
          <Card highlight>
            <SectionLabel accent>Hagid did this</SectionLabel>
            <Body>{run.data.message}</Body>
            <Meta>{run.data.action}</Meta>
          </Card>
        ) : null}

        <Meta>
          Speech input needs a native microphone module and a store privacy declaration,
          so it lands after the first release. The command routing is already here.
        </Meta>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  field: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.lg,
    padding: space.lg,
  },
  input: {
    minHeight: 90,
    fontFamily: font.family,
    fontSize: font.size.md + 1,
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
