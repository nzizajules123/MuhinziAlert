import React, { createContext, useContext, useMemo } from 'react';

import { DarkColors, LightColors, Palette } from '@/constants/colors';
import { useColorScheme } from '@/hooks/use-color-scheme';

export type ThemeMode = 'system' | 'light' | 'dark';

interface ThemeValue {
  colors: Palette;
  isDark: boolean;
  mode: ThemeMode;
}

const ThemeContext = createContext<ThemeValue>({ colors: LightColors, isDark: false, mode: 'system' });

/** Picks the light or dark palette from the user's choice (or the phone's setting). */
export function ThemeProvider({ mode, children }: { mode: ThemeMode; children: React.ReactNode }) {
  const system = useColorScheme();
  const isDark = mode === 'dark' || (mode === 'system' && system === 'dark');
  const value = useMemo<ThemeValue>(
    () => ({ colors: isDark ? DarkColors : LightColors, isDark, mode }),
    [isDark, mode]
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export const useColors = () => useContext(ThemeContext).colors;
export const useIsDark = () => useContext(ThemeContext).isDark;

/**
 * Theme-aware StyleSheet: `const useStyles = makeStyles((Colors) => StyleSheet.create({...}))`,
 * then `const styles = useStyles()` inside components. Built once per palette.
 */
export function makeStyles<T>(factory: (colors: Palette) => T) {
  const cache = new WeakMap<Palette, T>();
  return function useStyles(): T {
    const colors = useColors();
    let styles = cache.get(colors);
    if (!styles) {
      styles = factory(colors);
      cache.set(colors, styles);
    }
    return styles;
  };
}
