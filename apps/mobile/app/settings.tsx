import { Alert, Platform, Pressable, StyleSheet, Switch, Text, View } from 'react-native'
import { useRouter } from 'expo-router'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import type { Language, PublicUser } from '@life-os/shared'

import { api } from '@/lib/api'
import { useAuth } from '@/features/auth/AuthContext'
import { Body, Card, Meta, Screen, SectionLabel } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { Icon } from '@/ui/Icon'
import { colors, font, radius, space } from '@/theme'

const LANGUAGES: { value: Language; label: string }[] = [
  { value: 'so', label: 'Soomaali' },
  { value: 'en', label: 'English' },
]

export default function SettingsScreen() {
  const { user, signOut } = useAuth()
  const router = useRouter()
  const queryClient = useQueryClient()

  const update = useMutation({
    mutationFn: (patch: Partial<PublicUser>) =>
      api.patch<PublicUser>('/v1/users/me', patch),
    onSuccess: () => void queryClient.invalidateQueries(),
  })

  function confirmDelete() {
    const message =
      'This removes your account and everything in it. It cannot be undone. Export your data first if you want a copy.'

    // Alert is not implemented on web, where it would silently do nothing and
    // the button would look broken.
    if (Platform.OS === 'web') {
      if (globalThis.confirm?.(message))
        void api.delete('/v1/users/me').then(() => signOut())
      return
    }

    Alert.alert('Delete your account?', message, [
      { text: 'Keep it', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: () => void api.delete('/v1/users/me').then(() => signOut()),
      },
    ])
  }

  return (
    <Screen>
      <ScreenHeader title="Settings" />

      <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
        <Card muted>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
            <View style={styles.avatar}>
              <Text style={styles.avatarLetter}>
                {(user?.name ?? user?.email ?? '?').charAt(0).toUpperCase()}
              </Text>
            </View>
            <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
              <Text style={styles.name} numberOfLines={1}>
                {user?.name ?? 'Your account'}
              </Text>
              <Meta>
                {user?.email} · {user?.timezone}
              </Meta>
            </View>
          </View>
        </Card>

        <View style={{ gap: space.md }}>
          <SectionLabel>AI</SectionLabel>

          <Card muted>
            <Text style={styles.rowTitle}>Language Hagid replies in</Text>
            <Meta>Independent of the interface language.</Meta>
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              {LANGUAGES.map((language) => {
                const selected = user?.language === language.value
                return (
                  <Pressable
                    key={language.value}
                    accessibilityRole="radio"
                    accessibilityState={{ selected }}
                    onPress={() => update.mutate({ language: language.value })}
                    style={[styles.choice, selected && styles.choiceSelected]}
                  >
                    <Text
                      style={[styles.choiceLabel, selected && { color: colors.text }]}
                    >
                      {language.label}
                    </Text>
                  </Pressable>
                )
              })}
            </View>
          </Card>

          <Card muted>
            <View
              style={{ flexDirection: 'row', alignItems: 'flex-start', gap: space.md }}
            >
              <View style={{ flex: 1, minWidth: 0, gap: 4 }}>
                <Text style={styles.rowTitle}>Alarm sound</Text>
                <Meta>Plays even during quiet hours.</Meta>
              </View>
              <Switch
                accessibilityLabel="Alarm sound"
                value={user?.soundEnabled ?? true}
                onValueChange={(value) => update.mutate({ soundEnabled: value })}
                trackColor={{ false: 'rgba(11,31,58,0.9)', true: colors.accent }}
                thumbColor={colors.bg}
              />
            </View>
          </Card>

          <Card muted>
            <Text style={styles.rowTitle}>Your data and Gemini</Text>
            <Body>
              Tasks, notes, health and finance records are sent to Google&apos;s Gemini
              API so the coach can reason across them. That is how the intelligence works
              — and you should know it before you type anything sensitive.
            </Body>
          </Card>
        </View>

        <View style={{ gap: space.md }}>
          <SectionLabel>Account</SectionLabel>
          <View style={styles.list}>
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/upgrade')}
              style={styles.listRow}
            >
              <Text style={styles.listLabel}>Hagid Pro</Text>
              <Icon name="chevronRight" size={15} color={colors.textFaint} />
            </Pressable>
            <Pressable
              accessibilityRole="button"
              onPress={() => void api.get('/v1/users/me/export')}
              style={[styles.listRow, styles.listDivider]}
            >
              <Text style={styles.listLabel}>Export everything</Text>
              <Icon name="chevronRight" size={15} color={colors.textFaint} />
            </Pressable>
          </View>
        </View>

        <View style={{ gap: space.sm }}>
          <Pressable
            accessibilityRole="button"
            onPress={() => void signOut()}
            style={styles.signOut}
          >
            <Text style={styles.signOutLabel}>Sign out</Text>
          </Pressable>
          <Pressable
            accessibilityRole="button"
            onPress={confirmDelete}
            style={styles.danger}
          >
            <Text style={styles.dangerLabel}>Delete account</Text>
          </Pressable>
        </View>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  avatar: {
    width: 46,
    height: 46,
    borderRadius: radius.lg,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLetter: {
    fontFamily: font.family,
    fontSize: 18,
    fontWeight: font.weight.heavy,
    color: colors.onAccent,
  },
  name: {
    fontFamily: font.family,
    fontSize: font.size.lg,
    fontWeight: font.weight.bold,
    color: colors.text,
  },
  rowTitle: {
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    fontWeight: font.weight.bold,
    color: colors.text,
  },
  choice: {
    flex: 1,
    minHeight: 44,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceSelected: {
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.accentWash,
  },
  choiceLabel: {
    fontFamily: font.family,
    fontSize: font.size.sm,
    fontWeight: font.weight.bold,
    color: colors.textMuted,
  },
  list: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    overflow: 'hidden',
  },
  listRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 52,
    paddingHorizontal: space.lg,
  },
  listDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  listLabel: {
    flex: 1,
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    fontWeight: font.weight.semibold,
    color: colors.text,
  },
  signOut: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutLabel: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.bold,
    color: colors.text,
  },
  danger: {
    minHeight: 48,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerLabel: {
    fontFamily: font.family,
    fontSize: font.size.md,
    fontWeight: font.weight.semibold,
    color: colors.danger,
  },
})
