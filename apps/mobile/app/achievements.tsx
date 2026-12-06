import { StyleSheet, Text, View } from 'react-native'
import { useQuery } from '@tanstack/react-query'
import type { GamificationProfile } from '@life-os/shared'

import { api } from '@/lib/api'
import { Card, Heading, Meta, ProgressBar, Screen, SectionLabel, StatTile } from '@/ui'
import { ScreenHeader } from '@/ui/ScreenHeader'
import { QueryBoundary } from '@/ui/QueryBoundary'
import { Icon } from '@/ui/Icon'
import { colors, font, radius, space } from '@/theme'
import { relativeDay } from '@/lib/relative'

/** Points inside the current level. The API exposes a running total. */
const POINTS_PER_LEVEL = 100

/** Readable names for the achievement codes the API stores. */
const TITLES: Record<string, string> = {
  FIRST_TASK: 'First task closed',
  TASK_100: '100 tasks',
  FOCUS_50H: '50 focus hours',
  HABIT_30: '30-day habit',
  GOAL_COMPLETE: 'Goal completed',
  STREAK_7: 'A clean week',
}

export default function AchievementsScreen() {
  const query = useQuery({
    queryKey: ['gamification'],
    queryFn: ({ signal }) =>
      api.get<GamificationProfile>('/v1/gamification/profile', signal),
  })

  const profile = query.data

  return (
    <Screen>
      <ScreenHeader
        title="Achievements"
        subtitle={profile ? `Level ${profile.level}` : undefined}
      />

      <QueryBoundary
        data={profile ? [profile] : undefined}
        isLoading={query.isLoading}
        error={query.error}
        refetch={() => void query.refetch()}
        empty={{
          title: 'Nothing earned yet',
          body: 'Achievements come from work you actually finish. Nothing is awarded for signing up or opening the app.',
        }}
      >
        {([data]) => {
          if (!data) return null
          const intoLevel = data.points % POINTS_PER_LEVEL

          return (
            <View style={{ gap: space.xl, paddingBottom: space.xxl }}>
              <Card highlight>
                <View style={{ flexDirection: 'row', gap: space.md }}>
                  <StatTile value={String(data.points)} label="Points" />
                  <StatTile value={String(data.level)} label="Level" />
                </View>
                <ProgressBar value={intoLevel / POINTS_PER_LEVEL} />
                <Meta>
                  {POINTS_PER_LEVEL - intoLevel} points to level {data.level + 1}
                </Meta>
              </Card>

              {data.achievements.length > 0 ? (
                <View style={{ gap: space.md }}>
                  <SectionLabel>Earned</SectionLabel>
                  {data.achievements.map((achievement) => (
                    <View key={achievement.id} style={styles.row}>
                      <View style={styles.medal}>
                        <Icon name="focus" size={19} color={colors.onAccent} />
                      </View>
                      <View style={{ flex: 1, minWidth: 0, gap: 3 }}>
                        <Heading numberOfLines={1}>
                          {TITLES[achievement.type] ??
                            achievement.type.replace(/_/g, ' ')}
                        </Heading>
                        <Meta>{relativeDay(achievement.unlockedAt)}</Meta>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <Text style={styles.none}>
                  No achievements yet. They arrive on their own — there is nothing to
                  collect.
                </Text>
              )}
            </View>
          )
        }}
      </QueryBoundary>
    </Screen>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.lg,
    padding: space.lg,
  },
  medal: {
    width: 44,
    height: 44,
    borderRadius: radius.md,
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  none: {
    fontFamily: font.family,
    fontSize: font.size.md,
    lineHeight: 20,
    color: colors.textMuted,
  },
})
