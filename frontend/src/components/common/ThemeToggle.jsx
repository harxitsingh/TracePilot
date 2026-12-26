import React from 'react';
import { Sun, Moon, Monitor } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';

/**
 * Compact accessible theme button for Navbar, Auth headers, and Dashboard topbar.
 */
export function ThemeToggleButton({ className = '' }) {
  const { resolvedTheme, cycleTheme } = useTheme();
  const isDark = resolvedTheme === 'dark';

  return (
    <button
      type="button"
      onClick={cycleTheme}
      className={`inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-border bg-surface text-text-muted transition-colors hover:border-border-strong hover:bg-surface-hover hover:text-text ${className}`}
      aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
      title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
    >
      {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
    </button>
  );
}

/**
 * Three-way segmented selector (Light / Dark / System) used in Settings.
 */
export function ThemePreferenceSelector() {
  const { theme, setTheme } = useTheme();

  const options = [
    { id: 'light', label: 'Light', icon: Sun },
    { id: 'dark', label: 'Dark', icon: Moon },
    { id: 'system', label: 'System', icon: Monitor },
  ];

  return (
    <div
      role="radiogroup"
      aria-label="Theme preference"
      className="grid grid-cols-3 gap-2 rounded-xl border border-border bg-surface-inset p-1"
    >
      {options.map((opt) => {
        const Icon = opt.icon;
        const selected = theme === opt.id;
        return (
          <button
            key={opt.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(opt.id)}
            className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-medium transition-colors ${
              selected
                ? 'bg-primary text-white shadow-sm'
                : 'text-text-muted hover:bg-surface hover:text-text'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{opt.label}</span>
          </button>
        );
      })}
    </div>
  );
}

export default ThemeToggleButton;
