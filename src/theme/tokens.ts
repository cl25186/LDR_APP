// Design tokens — light & dark palettes plus spacing/type scale.

export const palette = {
  light: {
    background: '#FAF6F4',
    card: '#FFFFFF',
    blush: '#E8A0A8',
    rose: '#D96C7B',
    roseDeep: '#C25B6B',
    text: '#3A3238',
    textMuted: '#8A7F84',
    border: '#F0E6E2',
    overlay: 'rgba(0,0,0,0.4)',
    success: '#7BAE7F',
    warning: '#E9B872',
    asleep: '#7C8DB5',
  },
  dark: {
    background: '#1B1719',
    card: '#262022',
    blush: '#C98A94',
    rose: '#E0919E',
    roseDeep: '#F0A5B0',
    text: '#F2EDEF',
    textMuted: '#A89BA1',
    border: '#3A3236',
    overlay: 'rgba(0,0,0,0.6)',
    success: '#8FC493',
    warning: '#EDC68F',
    asleep: '#98A6CB',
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
  display: { fontSize: 30, lineHeight: 38, fontWeight: '700' as const },
  title: { fontSize: 20, lineHeight: 27, fontWeight: '700' as const },
  heading: { fontSize: 17, lineHeight: 23, fontWeight: '600' as const },
  body: { fontSize: 15, lineHeight: 22, fontWeight: '400' as const },
  caption: { fontSize: 12, lineHeight: 16, fontWeight: '400' as const },
};

export type ThemeColors = typeof palette.light;
