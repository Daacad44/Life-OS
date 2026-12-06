import { Pressable, StyleSheet, Text, View } from 'react-native'
import { useRouter, type Href } from 'expo-router'

import { ScreenHeader } from '@/ui/ScreenHeader'
import { IconTile } from '@/ui/Rows'
import { Screen, SectionLabel } from '@/ui'
import { Icon, type IconName } from '@/ui/Icon'
import { useAuth } from '@/features/auth/AuthContext'
import { colors, font, radius, space } from '@/theme'

type Entry = { label: string; href: Href; icon: IconName }

/**
 * Everything the four tabs do not carry.
 *
 * The groups match the product's own vocabulary, so someone who knows the web
 * app finds things where they expect. What has changed is that these are a
 * level down rather than presented as equals to the daily four.
 */
const GROUPS: { title: string; entries: Entry[] }[] = [
  {
    title: 'Core',
    entries: [
      { label: 'Tasks', href: '/tasks', icon: 'check' },
      { label: 'Goals', href: '/goals', icon: 'focus' },
      { label: 'Calendar', href: '/calendar', icon: 'calendar' },
      { label: 'Habits', href: '/habits', icon: 'repeat' },
      { label: 'Notes', href: '/notes', icon: 'home' },
    ],
  },
  {
    title: 'AI',
    entries: [
      { label: 'Reflection', href: '/reflection', icon: 'coach' },
      { label: 'Weekly review', href: '/review', icon: 'bolt' },
      { label: 'Analytics', href: '/analytics', icon: 'bolt' },
      { label: 'Suggestions', href: '/recommendations', icon: 'bolt' },
      { label: 'Voice', href: '/voice', icon: 'coach' },
      { label: 'Search', href: '/search', icon: 'home' },
      { label: 'Memory', href: '/memory', icon: 'coach' },
    ],
  },
  {
    title: 'Life',
    entries: [
      { label: 'Health', href: '/health', icon: 'repeat' },
      { label: 'Finance', href: '/finance', icon: 'bolt' },
      { label: 'Study', href: '/study', icon: 'check' },
      { label: 'Career', href: '/career', icon: 'focus' },
    ],
  },
  {
    title: 'Growth',
    entries: [
      { label: 'Business', href: '/business', icon: 'home' },
      { label: 'Automations', href: '/automations', icon: 'bolt' },
      { label: 'Achievements', href: '/achievements', icon: 'focus' },
      { label: 'Community', href: '/community', icon: 'coach' },
    ],
  },
  {
    title: 'Account',
    entries: [
      { label: 'Notifications', href: '/notifications', icon: 'bell' },
      { label: 'Settings', href: '/settings', icon: 'repeat' },
      { label: 'Hagid Pro', href: '/upgrade', icon: 'bolt' },
    ],
  },
]

export default function MenuScreen() {
  const router = useRouter()
  const { user } = useAuth()

  return (
    <Screen>
      <ScreenHeader title="Everything" subtitle={user?.email ?? undefined} />

      {GROUPS.map((group) => (
        <View key={group.title} style={styles.group}>
          <SectionLabel>{group.title}</SectionLabel>
          <View style={styles.card}>
            {group.entries.map((entry, index) => (
              <Pressable
                key={entry.label}
                accessibilityRole="link"
                onPress={() => router.push(entry.href)}
                style={({ pressed }) => [
                  styles.entry,
                  index > 0 && styles.entryDivider,
                  pressed && { opacity: 0.7 },
                ]}
              >
                <IconTile icon={entry.icon} />
                <Text style={styles.entryLabel}>{entry.label}</Text>
                <Icon name="chevronRight" size={15} color={colors.textFaint} />
              </Pressable>
            ))}
          </View>
        </View>
      ))}

      <View style={{ height: space.xxl }} />
    </Screen>
  )
}

const styles = StyleSheet.create({
  group: { gap: space.md, paddingBottom: space.xl },
  card: { backgroundColor: colors.surface, borderRadius: radius.lg, overflow: 'hidden' },
  entry: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    minHeight: 56,
  },
  entryDivider: { borderTopWidth: 1, borderTopColor: colors.border },
  entryLabel: {
    flex: 1,
    fontFamily: font.family,
    fontSize: font.size.md + 1,
    fontWeight: font.weight.semibold,
    color: colors.text,
  },
})
