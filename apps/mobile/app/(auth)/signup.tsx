import { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native'
import { Link } from 'expo-router'

import { Body, Button, Screen, Title } from '@/ui'
import { Wordmark } from '@/ui/Wordmark'
import { useAuth } from '@/features/auth/AuthContext'
import { ApiError } from '@/lib/api'
import { colors, font, space } from '@/theme'
import { Field } from './login'

/** Mirrors the backend's signupSchema, so the error arrives before the request. */
const MIN_PASSWORD = 8

export default function SignupScreen() {
  const { signUp } = useAuth()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function submit() {
    if (password.length < MIN_PASSWORD) {
      setError(`Use at least ${MIN_PASSWORD} characters for your password.`)
      return
    }

    setError(null)
    setBusy(true)
    try {
      await signUp({
        email: email.trim(),
        password,
        name: name.trim() || undefined,
      })
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Something went wrong. Try again in a moment.',
      )
      setBusy(false)
    }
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
            <Title>Create your account</Title>
            <Body>One workspace for your tasks, goals, habits and health.</Body>
          </View>

          <View style={styles.form}>
            <Field
              label="Full name"
              value={name}
              onChangeText={setName}
              autoComplete="name"
              textContentType="name"
            />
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
              autoComplete="new-password"
              textContentType="newPassword"
              onSubmitEditing={submit}
              returnKeyType="go"
            />
            <Text style={styles.hint}>At least {MIN_PASSWORD} characters.</Text>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <Button label="Create account" onPress={submit} loading={busy} full />
          </View>

          <View style={styles.footer}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <Link href="/(auth)/login" asChild>
              <Pressable accessibilityRole="link">
                <Text style={styles.footerLink}>Sign in</Text>
              </Pressable>
            </Link>
          </View>
        </View>
      </KeyboardAvoidingView>
    </Screen>
  )
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  content: { flex: 1, justifyContent: 'center', gap: space.xl, paddingBottom: space.xxl },
  intro: { gap: space.sm },
  form: { gap: space.lg },
  hint: {
    fontFamily: font.family,
    fontSize: font.size.sm,
    color: colors.textFaint,
    marginTop: -8,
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
