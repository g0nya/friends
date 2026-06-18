import type { Config } from 'tailwindcss';

// Monochrome design system derived from the reference mockup:
// white canvas, near-black ink, thin hairline borders, generous whitespace.
const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#0a0a0a',
        paper: '#ffffff',
        muted: '#6b6b6b',
        hairline: '#e6e6e6',
        panel: '#111111',
      },
      fontFamily: {
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        display: ['var(--font-display)', 'Georgia', 'serif'],
      },
      letterSpacing: {
        tightest: '-0.04em',
      },
      maxWidth: {
        content: '1200px',
      },
    },
  },
  plugins: [],
};

export default config;
