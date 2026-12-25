/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        // TracePilot design system tokens
        bg: '#09090B',
        surface: '#141417',
        'surface-hover': '#1B1B1F',
        border: '#27272A',
        'border-light': '#3F3F46',
        primary: {
          DEFAULT: '#8B5CF6',
          hover: '#7C3AED',
          soft: 'rgba(139, 92, 246, 0.12)',
        },
        secondary: {
          DEFAULT: '#22D3EE',
          soft: 'rgba(34, 211, 238, 0.12)',
        },
        text: {
          DEFAULT: '#FAFAFA',
          muted: '#A1A1AA',
          subtle: '#71717A',
        },
        success: '#22C55E',
        warning: '#F59E0B',
        error: '#EF4444',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};
