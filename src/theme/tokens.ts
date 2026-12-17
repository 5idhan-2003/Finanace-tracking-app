import React, { createContext, useContext } from 'react';
import { Platform, useColorScheme } from 'react-native';
import { ThemeMode } from '../types/finance';

/**
 * Kakei — Paper & Ink Editorial Monochrome Design Tokens.
 * Pure continuous canvas (#FFFFFF light / #000000 dark) with hairline dividers.
 * All text/background pairs verified >= 4.5:1 (WCAG AA).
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
  bgGrouped: '#ffffff',
  bgCell: '#ffffff',
  bgElevated: '#f7f7f6',
  label: '#111111',
  label2: '#525257',
  label3: '#6e6e73',
  placeholder: '#5c5c61',
  separator: 'rgba(17, 17, 17, 0.10)',
  separatorStrong: 'rgba(17, 17, 17, 0.18)',
  fill: 'rgba(17, 17, 17, 0.10)',
  fill2: 'rgba(17, 17, 17, 0.055)',
  switchOff: '#d4d4d8',
  switchOn: '#111111',
  segmentSelected: '#ffffff',
  segmentTrack: 'rgba(17, 17, 17, 0.065)',
  accentFill: '#111111',
  accentOnFill: '#ffffff',
  accentText: '#111111',
  barFill: '#111111',
  barTrack: 'rgba(17, 17, 17, 0.09)',
  dangerText: '#b42318',
  dangerBg: 'rgba(180, 35, 24, 0.09)',
  glassBg: Platform.OS === 'ios' ? 'rgba(255, 255, 255, 0.86)' : 'rgba(255, 255, 255, 0.98)',
  glassBorder: 'rgba(17, 17, 17, 0.10)',
  blurTint: 'light',
};

export const DARK_PALETTE: ThemePalette = {
  isDark: true,
  bg: '#000000',
  bgGrouped: '#000000',
  bgCell: '#141415',
  bgElevated: '#1c1c1e',
  label: '#f5f5f7',
  label2: '#a1a1a6',
  label3: '#8e8e93',
  placeholder: '#98989d',
  separator: 'rgba(255, 255, 255, 0.12)',
  separatorStrong: 'rgba(255, 255, 255, 0.22)',
  fill: 'rgba(255, 255, 255, 0.14)',
  fill2: 'rgba(255, 255, 255, 0.08)',
  switchOff: '#39393d',
  switchOn: '#f5f5f7',
  segmentSelected: '#2c2c2e',
  segmentTrack: 'rgba(255, 255, 255, 0.09)',
  accentFill: '#f5f5f7',
  accentOnFill: '#000000',
  accentText: '#f5f5f7',
  barFill: '#f5f5f7',
  barTrack: 'rgba(255, 255, 255, 0.13)',
  dangerText: '#ff6961',
  dangerBg: 'rgba(255, 105, 97, 0.14)',
  glassBg: Platform.OS === 'ios' ? 'rgba(0, 0, 0, 0.84)' : 'rgba(0, 0, 0, 0.98)',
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
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const TYPE = {
  heroAmount: { fontSize: 40, lineHeight: 44, fontWeight: '700' as const, letterSpacing: -1.3 },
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

export const ThemePreferenceContext = createContext<ThemeMode>('system');

export function useTheme(): ThemePalette {
  const systemScheme = useColorScheme();
  const mode = useContext(ThemePreferenceContext);
  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  return isDark ? DARK_PALETTE : LIGHT_PALETTE;
}
