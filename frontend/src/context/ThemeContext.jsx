import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

const ThemeContext = createContext(null);

const THEME_STORAGE_KEY = 'tracepilot_theme';
const VALID_THEMES = ['light', 'dark', 'system'];

function readSavedTheme() {
  try {
    const saved = localStorage.getItem(THEME_STORAGE_KEY);
    return VALID_THEMES.includes(saved) ? saved : 'dark';
  } catch {
    return 'dark';
  }
}

function getSystemPreference() {
  if (typeof window === 'undefined' || !window.matchMedia) return 'dark';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function resolveThemeMode(theme) {
  return theme === 'system' ? getSystemPreference() : theme;
}

function applyThemeToDocument(resolved) {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.dataset.theme = resolved;
  root.classList.toggle('dark', resolved === 'dark');
  root.style.colorScheme = resolved;
}

export function ThemeProvider({ children }) {
  const [theme, setThemeState] = useState(readSavedTheme);
  const [resolvedTheme, setResolvedTheme] = useState(() => resolveThemeMode(readSavedTheme()));

  // Apply resolved theme and watch system preference changes when theme === 'system'
  useEffect(() => {
    const sync = () => {
      const next = resolveThemeMode(theme);
      setResolvedTheme(next);
      applyThemeToDocument(next);
    };

    sync();

    if (theme !== 'system' || typeof window === 'undefined' || !window.matchMedia) {
      return undefined;
    }

    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const handleChange = () => sync();
    if (media.addEventListener) {
      media.addEventListener('change', handleChange);
      return () => media.removeEventListener('change', handleChange);
    }
    media.addListener(handleChange);
    return () => media.removeListener(handleChange);
  }, [theme]);

  const setTheme = useCallback((nextTheme) => {
    if (!VALID_THEMES.includes(nextTheme)) return;
    setThemeState(nextTheme);
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextTheme);
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const cycleTheme = useCallback(() => {
    // Simple toggle between light and dark when clicking quick button; system remains selectable in Settings
    setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');
  }, [resolvedTheme, setTheme]);

  // Theme-aware chart palette so Recharts SVG elements adapt seamlessly
  const chartColors = useMemo(
    () =>
      resolvedTheme === 'light'
        ? {
            grid: '#E2E8F0',
            tick: '#526074',
            legend: '#475569',
            primary: '#6D28D9',
            secondary: '#0891B2',
            success: '#16A34A',
            warning: '#D97706',
            danger: '#DC2626',
            baselineBar: '#94A3B8',
          }
        : {
            grid: '#27272A',
            tick: '#94949E',
            legend: '#A1A1AA',
            primary: '#8B5CF6',
            secondary: '#22D3EE',
            success: '#22C55E',
            warning: '#F59E0B',
            danger: '#EF4444',
            baselineBar: '#52525B',
          },
    [resolvedTheme]
  );

  const value = useMemo(
    () => ({
      theme,
      resolvedTheme,
      isDark: resolvedTheme === 'dark',
      setTheme,
      cycleTheme,
      chartColors,
    }),
    [theme, resolvedTheme, setTheme, cycleTheme, chartColors]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used inside a ThemeProvider');
  }
  return ctx;
}
