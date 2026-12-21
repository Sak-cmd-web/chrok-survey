import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: [
          'var(--font-sans)',
          'var(--font-khmer)',
          'system-ui',
          'sans-serif',
        ],
        mono: ['var(--font-mono)', 'ui-monospace', 'monospace'],
      },
      colors: {
        brand: {
          50: '#eef9fb',
          100: '#d4eff5',
          200: '#aee0ec',
          500: '#0b7a94',
          600: '#096379',
          700: '#0a4f62',
          800: '#0d4151',
          900: '#0f3643',
        },
      },
    },
  },
  plugins: [],
};

export default config;
