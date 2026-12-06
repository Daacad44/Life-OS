import { StyleSheet, Text, View } from 'react-native'
import Svg, { Path } from 'react-native-svg'

import { colors, font, space } from '@/theme'

/**
 * The Hagid mark: a compass needle that also reads as an H.
 *
 * "Hagid" means guidance in Somali, so the mark points rather than decorates.
 */
export function Wordmark({ size = 'md' }: { size?: 'sm' | 'md' }) {
  const box = size === 'sm' ? 30 : 38
  const glyph = size === 'sm' ? 17 : 21

  return (
    <View style={styles.row}>
      <View style={[styles.badge, { width: box, height: box, borderRadius: box * 0.3 }]}>
        <Svg width={glyph} height={glyph} viewBox="0 0 24 24" fill="none">
          <Path
            d="M12 3v7"
            stroke={colors.onAccent}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <Path
            d="m12 10 6 11-6-3.5L6 21z"
            stroke={colors.onAccent}
            strokeWidth={2.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
      <Text style={[styles.name, size === 'sm' && { fontSize: font.size.lg }]}>
        Hagid
      </Text>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  badge: {
    backgroundColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
  },
  name: {
    fontFamily: font.family,
    fontSize: font.size.xxl,
    fontWeight: font.weight.heavy,
    letterSpacing: -0.4,
    color: colors.text,
  },
})
