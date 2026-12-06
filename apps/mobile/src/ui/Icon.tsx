import Svg, { Circle, Path, Rect } from 'react-native-svg'

import { colors } from '@/theme'

/**
 * The app's icon set, drawn inline rather than pulled from an icon font.
 *
 * Every glyph is a 24x24 stroke path on the same grid, so they sit together
 * without optical correction, and they inherit colour like text does.
 */
export type IconName =
  | 'home'
  | 'calendar'
  | 'coach'
  | 'focus'
  | 'check'
  | 'play'
  | 'repeat'
  | 'plus'
  | 'chevronLeft'
  | 'chevronRight'
  | 'bolt'
  | 'bell'
  | 'send'

type IconProps = {
  name: IconName
  size?: number
  color?: string
  /** Decorative icons are hidden from screen readers; label the rest. */
  label?: string
}

export function Icon({ name, size = 21, color = colors.textMuted, label }: IconProps) {
  const stroke = {
    stroke: color,
    strokeWidth: 2,
    strokeLinecap: 'round' as const,
    strokeLinejoin: 'round' as const,
    fill: 'none',
  }

  return (
    <Svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      accessibilityRole={label ? 'image' : undefined}
      accessibilityLabel={label}
      aria-hidden={label ? undefined : true}
    >
      {name === 'home' && (
        <>
          <Path d="M3 10.5 12 3l9 7.5" {...stroke} />
          <Path d="M5 9.5V21h14V9.5" {...stroke} />
        </>
      )}
      {name === 'calendar' && (
        <>
          <Rect x={3} y={5} width={18} height={16} rx={3} {...stroke} />
          <Path d="M3 10h18M8 3v4M16 3v4" {...stroke} />
        </>
      )}
      {name === 'coach' && (
        <>
          <Path d="M21 12a8 8 0 1 1-3.1-6.3" {...stroke} />
          <Path d="M12 8v4l3 2" {...stroke} />
        </>
      )}
      {name === 'focus' && (
        <>
          <Circle cx={12} cy={12} r={9} {...stroke} />
          <Circle cx={12} cy={12} r={3.5} {...stroke} />
        </>
      )}
      {name === 'check' && <Path d="M20 6 9 17l-5-5" {...stroke} strokeWidth={2.6} />}
      {name === 'play' && <Path d="M6 4l14 8-14 8z" {...stroke} strokeWidth={2.4} />}
      {name === 'repeat' && (
        <>
          <Path d="M3 12a9 9 0 1 0 2.6-6.4" {...stroke} />
          <Path d="M3 4v5h5" {...stroke} />
        </>
      )}
      {name === 'plus' && <Path d="M12 5v14M5 12h14" {...stroke} strokeWidth={2.6} />}
      {name === 'chevronLeft' && <Path d="M15 6l-6 6 6 6" {...stroke} />}
      {name === 'chevronRight' && <Path d="m9 6 6 6-6 6" {...stroke} />}
      {name === 'bolt' && (
        <>
          <Path d="M12 3v7" {...stroke} strokeWidth={2.2} />
          <Path d="m12 10 6 11-6-3.5L6 21z" {...stroke} strokeWidth={2.2} />
        </>
      )}
      {name === 'bell' && (
        <>
          <Path d="M18 8a6 6 0 1 0-12 0c0 7-3 9-3 9h18s-3-2-3-9" {...stroke} />
          <Path d="M13.7 21a2 2 0 0 1-3.4 0" {...stroke} />
        </>
      )}
      {name === 'send' && (
        <>
          <Path d="M4 12h15" {...stroke} strokeWidth={2.4} />
          <Path d="m13 6 6 6-6 6" {...stroke} strokeWidth={2.4} />
        </>
      )}
    </Svg>
  )
}
