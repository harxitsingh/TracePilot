/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class', '[data-theme="dark"]'],
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // TracePilot semantic design tokens backed by RGB CSS variables
        bg: {
          DEFAULT: 'rgb(var(--tp-bg) / <alpha-value>)',
          subtle: 'rgb(var(--tp-bg-subtle) / <alpha-value>)',
        },
        surface: {
          DEFAULT: 'rgb(var(--tp-surface) / <alpha-value>)',
          hover: 'rgb(var(--tp-surface-hover) / <alpha-value>)',
          inset: 'rgb(var(--tp-surface-inset) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'rgb(var(--tp-border) / <alpha-value>)',
          strong: 'rgb(var(--tp-border-strong) / <alpha-value>)',
          light: 'rgb(var(--tp-border-strong) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--tp-primary) / <alpha-value>)',
          hover: 'rgb(var(--tp-primary-hover) / <alpha-value>)',
          text: 'rgb(var(--tp-primary-text) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'rgb(var(--tp-secondary) / <alpha-value>)',
          text: 'rgb(var(--tp-secondary-text) / <alpha-value>)',
        },
        text: {
          DEFAULT: 'rgb(var(--tp-text) / <alpha-value>)',
          muted: 'rgb(var(--tp-text-muted) / <alpha-value>)',
          subtle: 'rgb(var(--tp-text-subtle) / <alpha-value>)',
        },
        success: {
          DEFAULT: 'rgb(var(--tp-success) / <alpha-value>)',
          text: 'rgb(var(--tp-success-text) / <alpha-value>)',
        },
        warning: {
          DEFAULT: 'rgb(var(--tp-warning) / <alpha-value>)',
          text: 'rgb(var(--tp-warning-text) / <alpha-value>)',
        },
        danger: {
          DEFAULT: 'rgb(var(--tp-danger) / <alpha-value>)',
          text: 'rgb(var(--tp-danger-text) / <alpha-value>)',
        },
        error: 'rgb(var(--tp-danger) / <alpha-value>)',
        code: 'rgb(var(--tp-code-text) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: 'var(--tp-card-shadow)',
        popover: 'var(--tp-popover-shadow)',
      },
    },
  },
  plugins: [],
};
