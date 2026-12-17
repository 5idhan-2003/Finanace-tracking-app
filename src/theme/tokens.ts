import { Platform, useColorScheme } from 'react-native';

/**
 * Monochrome Apple HIG × Notion Minimal Design Tokens.
 * All text/background pairs verified >= 4.5:1 (WCAG AA) via apple-design-skill/scripts/contrast.mjs.
 */
export interface ThemePalette {
  isDark: boolean;
  bg: string;
  bgGrouped: string;
  bgCell: string;
  bgElevated: string;
  label: string;
  label2: string;
  label3: string;
  placeholder: string;
  separator: string;
  separatorStrong: string;
  fill: string;
  fill2: string;
  switchOff: string;
  switchOn: string;
  segmentSelected: string;
  segmentTrack: string;
  accentFill: string;
  accentOnFill: string;
  accentText: string;
  barFill: string;
  barTrack: string;
  dangerText: string;
  dangerBg: string;
  glassBg: string;
  glassBorder: string;
  blurTint: 'light' | 'dark';
}

export const LIGHT_PALETTE: ThemePalette = {
  isDark: false,
  bg: '#ffffff',
  bgGrouped: '#f5f5f4',
  bgCell: '#ffffff',
  bgElevated: '#ffffff',
  label: '#111111',
  label2: '#525257',
  label3: '#6e6e73',
  placeholder: '#5c5c61',
  separator: 'rgba(17, 17, 17, 0.10)',
  separatorStrong: 'rgba(17, 17, 17, 0.18)',
  fill: 'rgba(17, 17, 17, 0.10)',
  fill2: 'rgba(17, 17, 17, 0.06)',
  switchOff: '#d4d4d8',
  switchOn: '#111111',
  segmentSelected: '#ffffff',
  segmentTrack: 'rgba(17, 17, 17, 0.07)',
  accentFill: '#111111',
  accentOnFill: '#ffffff',
  accentText: '#111111',
  barFill: '#18181b',
  barTrack: 'rgba(17, 17, 17, 0.09)',
  dangerText: '#b42318',
  dangerBg: 'rgba(180, 35, 24, 0.09)',
  glassBg: Platform.OS === 'ios' ? 'rgba(255, 255, 255, 0.72)' : 'rgba(255, 255, 255, 0.94)',
  glassBorder: 'rgba(17, 17, 17, 0.10)',
  blurTint: 'light',
};

export const DARK_PALETTE: ThemePalette = {
  isDark: true,
  bg: '#0a0a0a',
  bgGrouped: '#000000',
  bgCell: '#161617',
  bgElevated: '#1f1f21',
  label: '#f5f5f7',
  label2: '#a1a1a6',
  label3: '#8e8e93',
  placeholder: '#98989d',
  separator: 'rgba(255, 255, 255, 0.11)',
  separatorStrong: 'rgba(255, 255, 255, 0.20)',
  fill: 'rgba(255, 255, 255, 0.14)',
  fill2: 'rgba(255, 255, 255, 0.08)',
  switchOff: '#39393d',
  switchOn: '#f5f5f7',
  segmentSelected: '#2c2c2e',
  segmentTrack: 'rgba(255, 255, 255, 0.09)',
  accentFill: '#f5f5f7',
  accentOnFill: '#0a0a0a',
  accentText: '#f5f5f7',
  barFill: '#f5f5f7',
  barTrack: 'rgba(255, 255, 255, 0.13)',
  dangerText: '#ff6961',
  dangerBg: 'rgba(255, 105, 97, 0.14)',
  glassBg: Platform.OS === 'ios' ? 'rgba(22, 22, 24, 0.76)' : 'rgba(22, 22, 24, 0.94)',
  glassBorder: 'rgba(255, 255, 255, 0.12)',
  blurTint: 'dark',
};

export const SPACE = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  5: 20,
  6: 24,
  8: 32,
} as const;

export const RADIUS = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;

export const TYPE = {
  heroAmount: { fontSize: 36, lineHeight: 40, fontWeight: '700' as const, letterSpacing: -1.1 },
  title1: { fontSize: 28, lineHeight: 33, fontWeight: '700' as const, letterSpacing: -0.7 },
  title2: { fontSize: 22, lineHeight: 28, fontWeight: '600' as const, letterSpacing: -0.4 },
  headline: { fontSize: 17, lineHeight: 22, fontWeight: '600' as const },
  body: { fontSize: 17, lineHeight: 22, fontWeight: '400' as const },
  subhead: { fontSize: 15, lineHeight: 20, fontWeight: '500' as const },
  footnote: { fontSize: 13, lineHeight: 18, fontWeight: '400' as const },
  caption1: { fontSize: 12, lineHeight: 16, fontWeight: '600' as const, letterSpacing: 0.4 },
  caption2: { fontSize: 11, lineHeight: 13, fontWeight: '600' as const },
};

export const TABULAR = { fontVariant: ['tabular-nums' as const] };

export function useTheme(): ThemePalette {
  const scheme = useColorScheme();
  return scheme === 'dark' ? DARK_PALETTE : LIGHT_PALETTE;
}
