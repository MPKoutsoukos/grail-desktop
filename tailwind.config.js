// The look follows grailnotebook.com: monospace everywhere, the xterm colours (theme/themes.ts), square
// corners and 1px lines. Newsreader is only for the wordmark and the serif reading font.

const MONO = ['"JetBrains Mono Variable"', 'ui-monospace', '"Cascadia Mono"', 'Consolas', 'monospace']

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    // Square corners throughout.
    borderRadius: { none: '0', DEFAULT: '0', sm: '0', md: '0', lg: '0', xl: '0', '2xl': '0', '3xl': '0', full: '0' },
    extend: {
      fontFamily: {
        sans: MONO,
        serif: MONO,
        mono: MONO,
        wordmark: ['"Newsreader Variable"', 'Georgia', 'serif'],
        read: ['var(--font-read)'],
      },
      // Role-based tokens backed by CSS variables (see theme/themes.ts).
      colors: {
        ink: {
          DEFAULT: 'rgb(var(--ink) / <alpha-value>)',
          surface: 'rgb(var(--ink-surface) / <alpha-value>)',
          surface2: 'rgb(var(--ink-surface2) / <alpha-value>)',
        },
        paper: {
          DEFAULT: 'rgb(var(--paper) / <alpha-value>)',
          dim: 'rgb(var(--paper-dim) / <alpha-value>)',
          dimmer: 'rgb(var(--paper-dimmer) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--accent) / <alpha-value>)',
          light: 'rgb(var(--accent-light) / <alpha-value>)',
        },
        'on-accent': 'rgb(var(--on-accent) / <alpha-value>)',
        link: 'rgb(var(--link) / <alpha-value>)',
        warn: '#ff5f5f',
      },
      boxShadow: { lift: 'none', fab: 'none' },
      keyframes: {
        slideUp: { from: { transform: 'translateY(100%)' }, to: { transform: 'translateY(0)' } },
        slideIn: { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        fadeIn: { from: { opacity: 0, transform: 'translateY(6px)' }, to: { opacity: 1, transform: 'none' } },
        fade: { from: { opacity: 0 }, to: { opacity: 1 } },
      },
      animation: {
        'slide-up': 'slideUp 220ms cubic-bezier(.2,.8,.2,1)',
        'slide-in': 'slideIn 220ms cubic-bezier(.2,.8,.2,1)',
        'fade-in': 'fadeIn 220ms ease-out',
        fade: 'fade 160ms ease-out',
      },
    },
  },
  plugins: [],
}
