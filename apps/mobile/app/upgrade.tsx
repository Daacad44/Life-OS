import { useState } from 'react'
import { Pressable, StyleSheet, Text, View } from 'react-native'

import { Body, Button, Meta, Screen, Title } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { Icon } from '@/ui/Icon'
import { colors, font, radius, space } from '@/theme'

/**
 * What Pro adds, stated against what free already does.
 *
 * Each line names the free limit rather than only the Pro benefit, because a
 * pricing page that hides the free tier's shape reads as a trick once someone
 * finds the limit on their own.
 */
const FEATURES = [
  { title: 'A brief every morning', free: 'Free gives you one a week' },
  {
    title: 'Unlimited goals and coach messages',
    free: 'Free allows 3 goals and 20 messages a month',
  },
  { title: 'Automatic rebalancing', free: 'Hagid moves work before a week overfills' },
  { title: 'Full history and export', free: 'Free keeps the last 90 days' },
]

const PLANS = [
  { id: 'monthly', label: 'Monthly', price: '$6', note: '' },
  { id: 'yearly', label: 'Yearly', price: '$50', note: 'save 30%' },
] as const

export default function UpgradeScreen() {
  const [plan, setPlan] = useState<(typeof PLANS)[number]['id']>('yearly')

  return (
    <Screen>
      <ScreenHeader title="Hagid Pro" subtitle="Cancel any time" />

      <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
        <View style={{ gap: space.md }}>
          <View style={styles.mark}>
            <Icon name="bolt" size={24} color={colors.onAccent} />
          </View>
          <Title>Hagid Pro</Title>
          <Body>
            The free plan keeps your whole life in one place. Pro is for when you want
            Hagid thinking about it with you.
          </Body>
        </View>

        <View style={{ gap: space.lg }}>
          {FEATURES.map((feature) => (
            <View key={feature.title} style={styles.feature}>
              <Icon name="check" size={17} color={colors.accent} />
              <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                <Text style={styles.featureTitle}>{feature.title}</Text>
                <Meta>{feature.free}</Meta>
              </View>
            </View>
          ))}
        </View>

        <View style={{ flexDirection: 'row', gap: space.md }}>
          {PLANS.map((option) => {
            const selected = plan === option.id
            return (
              <Pressable
                key={option.id}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                accessibilityLabel={`${option.label}, ${option.price}`}
                onPress={() => setPlan(option.id)}
                style={[styles.plan, selected && styles.planSelected]}
              >
                <Text
                  style={[styles.planLabel, selected && { color: colors.accentText }]}
                >
                  {option.label}
                  {option.note ? ` · ${option.note}` : ''}
                </Text>
                <Text style={styles.planPrice}>{option.price}</Text>
              </Pressable>
            )
          })}
        </View>

        <Button label="Start 14-day trial" onPress={() => {}} full />

        <Meta>
          No card for the trial. Your data stays yours either way — export it whenever you
          like.
        </Meta>
      </View>
    </Screen>
  )
}

const styles = StyleSheet.create({
  mark: {
    width: 46,
    height: 46,
    borderRadius: radius.lg,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  feature: { flexDirection: 'row', gap: space.md, alignItems: 'flex-start' },
  featureTitle: {
    fontFamily: font.family,
    fontSize: font.size.md + 0.5,
    fontWeight: font.weight.bold,
    color: colors.text,
  },
  plan: {
    flex: 1,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    padding: space.lg,
    gap: 3,
  },
  planSelected: {
    borderWidth: 2,
    borderColor: colors.accent,
    backgroundColor: colors.accentWash,
  },
  planLabel: {
    fontFamily: font.family,
    fontSize: font.size.xs + 0.5,
    fontWeight: font.weight.bold,
    color: colors.textMuted,
  },
  planPrice: {
    fontFamily: font.family,
    fontSize: 19,
    fontWeight: font.weight.heavy,
    letterSpacing: -0.4,
    color: colors.text,
  },
})
