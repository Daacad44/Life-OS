import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { Link } from 'expo-router'

import { Body, Button, Screen, Title } from '@/ui'
import { useAuth } from '@/features/auth/AuthContext'
import { ApiError } from '@/lib/api'
import { colors, font, radius, space } from '@/theme'
import { Wordmark } from '@/ui/Wordmark'

export default function LoginScreen() {
  const { signIn } = useAuth()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    setError(null)
    setBusy(true)
    try {
      await signIn({ email: email.trim(), password })
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Something went wrong. Try again in a moment.',
      )
      setBusy(false)
    }
    // On success the auth gate swaps the route out, so there is nothing to
    // reset — setting state on an unmounted screen would only warn.
  }

  return (
    <Screen scroll={false}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={styles.fill}
      >
        <View style={styles.content}>
          <Wordmark />

          <View style={styles.intro}>
            <Title>Welcome back</Title>
            <Body>Sign in to pick up where you left off.</Body>
          </View>

          <View style={styles.form}>
            <Field
              label="Email address"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              textContentType="emailAddress"
            />
            <Field
              label="Password"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
              autoComplete="current-password"
              textContentType="password"
              onSubmitEditing={submit}
              returnKeyType="go"
            />

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Button label="Sign in" onPress={submit} loading={busy} full />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>New to Hagid? </Text>
            <Link href="/(auth)/signup" asChild>
              <Pressable accessibilityRole="link">
                <Text style={styles.footerLink}>Create an account</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  )
}

type FieldProps = React.ComponentProps<typeof TextInput> & { label: string }

export function Field({ label, style, ...rest }: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.textFaint}
        style={[styles.input, style]}
        {...rest}
      />
    </View>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: {
    flex: 1,
    justifyContent: 'center',
    gap: space.xxl,
    paddingBottom: space.xxl,
  },
  intro: { gap: space.sm },
  form: { gap: space.lg },
  field: { gap: space.sm },
  fieldLabel: {
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.semibold,
    color: colors.textMuted,
  },
  input: {
    minHeight: 52,
    borderRadius: radius.md,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: space.lg,
    fontFamily: font.family,
    fontSize: font.size.lg,
    color: colors.text,
  },
  error: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.semibold,
    color: colors.danger,
  },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: {
    fontFamily: font.family,
    fontSize: font.size.md,
    color: colors.textMuted,
  },
  footerLink: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.bold,
    color: colors.accent,
  },
})
