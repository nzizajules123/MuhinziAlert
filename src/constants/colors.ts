export const Colors = {
  // Surfaces
  background: '#F4F6F1',
  card: '#FFFFFF',
  cardSubtle: '#F0F3EC',
  pillBg: '#ECF0E8',
  overlay: 'rgba(12, 20, 12, 0.55)',

  // Brand Greens
  primary: '#1F5E24',
  primaryDark: '#123F17',
  primaryLight: '#2F7D35',
  mint: '#C4F9B8',
  mintSoft: '#E6F8E1',
  mintBorder: '#2C6E31',
  leaf: '#4CAF50',

  // Weather Blues
  weatherBlue: '#0086CE',
  weatherBlueDark: '#006BA6',
  weatherBlueBadge: '#006EA9',
  weatherBlueLight: '#E6F4FC',

  // AI Gradient
  aiGreen: '#1E7A44',
  aiTeal: '#0F6B7A',
  aiBlue: '#0086CE',

  // Dark Notch Widget
  notchBg: '#1D201B',
  notchButtonDark: '#3A3E37',
  notchMintText: '#A8F0A0',

  // Alerts
  danger: '#C62828',
  dangerSoft: '#FDECEC',
  info: '#0277BD',
  infoSoft: '#E5F4FD',
  warning: '#E06C00',
  warningSoft: '#FFF3E0',
  success: '#2E7D32',
  successSoft: '#E8F5E9',
  sun: '#F5A623',

  // Text
  textPrimary: '#152015',
  textSecondary: '#4E564C',
  textMuted: '#7A8278',
  textWhite: '#FFFFFF',
  textOnDarkMuted: 'rgba(255,255,255,0.78)',

  // Borders
  border: '#DDE3DA',
  borderStrong: '#BFC7BC',
  divider: '#E8ECE5',
};

/** Gradient stops used by hero surfaces. */
export const Gradients = {
  brand: ['#123F17', '#1F5E24', '#2F7D35'] as const,
  ai: ['#1E7A44', '#0F6B7A', '#0086CE'] as const,
  sky: {
    sunny: ['#F7B733', '#FC9D45', '#F27A54'] as const,
    partly_cloudy: ['#3A8DDE', '#4FA3E8', '#7CC0F0'] as const,
    drizzle: ['#2D7FC1', '#3C95D2', '#5BAFE0'] as const,
    rain: ['#0B5E94', '#0A78BE', '#1E95D8'] as const,
    storm: ['#2C2F4A', '#3F4A72', '#55638F'] as const,
  },
};

export const Radius = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
};

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
  screen: 18,
};

/** Cross-platform soft elevation (boxShadow works on iOS, Android new arch and web). */
export const Shadows = {
  sm: { boxShadow: '0px 1px 3px rgba(20, 40, 20, 0.08)' },
  md: { boxShadow: '0px 6px 18px rgba(20, 40, 20, 0.08)' },
  lg: { boxShadow: '0px 12px 28px rgba(20, 40, 20, 0.16)' },
  colored: (rgba: string) => ({ boxShadow: `0px 10px 24px ${rgba}` }),
};

export const Type = {
  display: { fontSize: 56, fontWeight: '800' as const, letterSpacing: -2 },
  h1: { fontSize: 26, fontWeight: '800' as const, letterSpacing: -0.5 },
  h2: { fontSize: 19, fontWeight: '800' as const, letterSpacing: -0.2 },
  h3: { fontSize: 16, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const, lineHeight: 21 },
  small: { fontSize: 13, fontWeight: '500' as const },
  overline: { fontSize: 11, fontWeight: '800' as const, letterSpacing: 1.1 },
};
