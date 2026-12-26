import { Platform } from 'react-native';

// Design tokens — "closer." look: pale lavender canvas, white cards, soft
// purple accents, serif display headings.

const serif = Platform.select({
  ios: 'Georgia',
  android: 'serif',
  web: 'Georgia, "Times New Roman", serif',
  default: 'serif',
}) as string;

export const palette = {
  light: {
    background: '#F7F5FB',
    card: '#FFFFFF',
    blush: '#EDE9F8', // soft lavender fill (active pills, accent cards)
    rose: '#6C5CE7', // soft purple primary
    roseDeep: '#5842C4', // link / pressed purple
    hero: '#2B2140', // dark purple hero card
    heroText: '#FFFFFF',
    text: '#1F1B2E',
    textMuted: '#6E6880',
    border: '#ECE8F5',
    overlay: 'rgba(20, 12, 40, 0.45)',
    success: '#4CAF7D',
    warning: '#E5A94B',
    asleep: '#8E9BC4',
  },
  dark: {
    background: '#17141F',
    card: '#221E2E',
    blush: '#3A3350',
    rose: '#8B7BF7',
    roseDeep: '#B4A7FF',
    hero: '#0F0B1E',
    heroText: '#FFFFFF',
    text: '#F2EDF7',
    textMuted: '#A79FC0',
    border: '#342E47',
    overlay: 'rgba(0, 0, 0, 0.6)',
    success: '#7FC99B',
    warning: '#F0C077',
    asleep: '#A8B6E0',
  },
};

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
};

export const radius = {
  sm: 10,
  md: 16,
  lg: 24,
  pill: 999,
};

export const type = {
  display: { fontSize: 34, lineHeight: 42, fontWeight: '700' as const, fontFamily: serif, letterSpacing: -0.5 },
  title: { fontSize: 24, lineHeight: 32, fontWeight: '700' as const, fontFamily: serif },
  heading: { fontSize: 16, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
  overline: { fontSize: 11, lineHeight: 14, fontWeight: '700' as const, letterSpacing: 1.2, textTransform: 'uppercase' as const },
};

export type ThemeColors = typeof palette.light;
