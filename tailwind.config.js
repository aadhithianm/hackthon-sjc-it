/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: 'var(--surface)',
        ink: 'var(--ink)',
        'ink-2': 'var(--ink-2)',
        'ink-3': 'var(--ink-3)',
        rule: 'var(--rule)',
        'rule-structural': 'var(--rule-structural)',
        signal: 'var(--signal)',
        ok: 'var(--ok)',
        wait: 'var(--wait)',
        info: 'var(--info)',
      },
      fontFamily: {
        sans: ['Anek Latin', 'Anek Tamil', 'system-ui', 'sans-serif'],
        display: ['Anek Latin', 'Anek Tamil', 'system-ui', 'sans-serif'],
        mono: ['Spline Sans Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      borderRadius: {
        DEFAULT: '2px',
        sm: '2px',
        md: '2px',
        lg: '2px',
      },
      fontSize: {
        xs: ['12px', { lineHeight: '1.45' }],
        sm: ['14px', { lineHeight: '1.5' }],
        base: ['16px', { lineHeight: '1.55' }],
        xl: ['20px', { lineHeight: '1.35' }],
        '3xl': ['28px', { lineHeight: '1.18' }],
        '5xl': ['44px', { lineHeight: '1.08' }],
        '7xl': ['72px', { lineHeight: '1.05' }],
      },
    },
  },
  plugins: [],
};
