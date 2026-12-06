/**
 * Hagid design tokens.
 *
 * Navy and amber come from the DaljirTech palette, so Hagid reads as part of
 * the same family as the other products rather than a separate brand.
 *
 * Amber is the only accent, and it is spent on one thing per screen: the next
 * action. A screen with three amber elements has no next action, it has three
 * competing ones.
 */

export const colors = {
  /** Page background. */
  bg: '#0B1F3A',
  /** Deeper background for immersive screens such as a running focus session. */
  bgDeep: '#081629',
  /** Raised surface: cards, inputs, list rows. */
  surface: '#132B4A',
  /** Surface at rest — a row that is present but not the point. */
  surfaceMuted: 'rgba(19, 43, 74, 0.6)',
  /** Hairline borders. */
  border: 'rgba(248, 250, 252, 0.08)',
  /** Border on an interactive control. */
  borderStrong: 'rgba(248, 250, 252, 0.16)',

  /** The single accent. */
  accent: '#F59E0B',
  /** Accent for text on a dark surface, where #F59E0B is a little hot. */
  accentText: '#FBBF24',
  /** Accent as a wash behind itself. */
  accentWash: 'rgba(245, 158, 11, 0.12)',
  accentBorder: 'rgba(245, 158, 11, 0.3)',

  /** Secondary fill for data that is not the accent: meeting blocks, bars. */
  blue: '#3F6698',

  text: '#F8FAFC',
  /** Body copy on a card. */
  textBody: '#C9D6E8',
  /** Labels, metadata, anything the eye should skip first. */
  textMuted: '#94A8C4',
  /** Quietest readable grey. Still 4.5:1 on bg at 12px. */
  textFaint: '#8097B8',
  /** Text and icons on an amber fill. */
  onAccent: '#0B1F3A',

  danger: '#F08A8A',
  dangerBorder: 'rgba(224, 82, 82, 0.45)',
} as const

/** 4-point scale. Gaps between unrelated blocks are 16 or 20; inside a card, 8 to 14. */
export const space = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const

export const radius = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  pill: 999,
} as const

export const font = {
  /** Loaded from Google Fonts on web and bundled on native; see useAppFonts. */
  family: 'Manrope',
  size: {
    /** Metadata, badges. */
    xs: 11,
    /** Labels and secondary lines. */
    sm: 12,
    /** Body copy. */
    md: 13.5,
    /** List row titles. */
    lg: 15,
    /** Card headlines. */
    xl: 17,
    /** Screen titles. */
    xxl: 20,
    /** The one number or greeting a screen leads with. */
    display: 26,
  },
  weight: {
    regular: '400',
    medium: '500',
    semibold: '600',
    bold: '700',
    heavy: '800',
  },
} as const

/** Minimum tap target. Anything interactive is at least this tall. */
export const TAP_TARGET = 44

export type Theme = {
  colors: typeof colors
  space: typeof space
  radius: typeof radius
  font: typeof font
}

export const theme: Theme = { colors, space, radius, font }
