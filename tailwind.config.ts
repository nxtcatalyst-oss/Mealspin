import type { Config } from 'tailwindcss'

// Modern diner palette: warm cream paper, tomato red, mustard yellow, deep teal.
const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        cream: '#FBF4E6',
        paper: '#FFFDF8',
        line: '#E8DCC6',
        ink: {
          DEFAULT: '#2A211C',
          soft: '#5E524A',
          faint: '#8A7E74',
        },
        tomato: {
          DEFAULT: '#C8412C',
          dark: '#A63322',
          light: '#F8E1DB',
        },
        mustard: {
          DEFAULT: '#E9B23F',
          dark: '#B9861C',
          light: '#FBEFD2',
        },
        teal: {
          DEFAULT: '#1E6B68',
          dark: '#16514F',
          light: '#DDEDEA',
        },
      },
      fontFamily: {
        display: ['var(--font-fraunces)', 'Georgia', 'serif'],
        sans: ['var(--font-inter)', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(42,33,28,0.06), 0 2px 8px rgba(42,33,28,0.06)',
        plate: '0 2px 4px rgba(42,33,28,0.08), 0 12px 32px rgba(42,33,28,0.14)',
      },
    },
  },
  plugins: [],
}

export default config
