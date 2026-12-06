import { Tabs } from 'expo-router'

import { Icon, type IconName } from '@/ui/Icon'
import { colors, font } from '@/theme'

/**
 * Four tabs, not twenty-seven.
 *
 * The product has far more surfaces than this, but almost nobody uses more
 * than a handful daily. The rest are reachable from inside these four and from
 * search; presenting them all as equals is what makes a tool feel like a
 * control panel.
 */
const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'today', title: 'Today', icon: 'home' },
  { name: 'week', title: 'Week', icon: 'calendar' },
  { name: 'coach', title: 'Coach', icon: 'coach' },
  { name: 'focus', title: 'Focus', icon: 'focus' },
]

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: '#0A1B32',
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 74,
          paddingTop: 10,
          paddingBottom: 14,
        },
        tabBarLabelStyle: {
          fontFamily: font.family,
          fontSize: 10.5,
          fontWeight: font.weight.semibold,
        },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color }) => <Icon name={tab.icon} color={color} size={21} />,
          }}
        />
      ))}
    </Tabs>
  )
}
