/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        tf: {
          bg: '#F5F0E8',
          secondary: '#EAE0D2',
          card: '#FFFDF9',
          brown: '#6F4E37',
          'brown-dark': '#493323',
          'brown-soft': '#A07855',
          accent: '#D6C2A8',
          border: '#E4D8C8',
          text: '#33251D',
          muted: '#817366',
          sage: '#4B6B50',
          'sage-bg': '#EEF3EE',
          'sage-border': '#C7D6C8',
          amber: '#8C5E2A',
          'amber-bg': '#F9F2E7',
          'amber-border': '#E6D3B8',
          terracotta: '#9A463B',
          'terracotta-bg': '#FBF0EE',
          'terracotta-border': '#E7C8C3',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(51, 37, 29, 0.04)',
        'card-hover': '0 4px 12px -2px rgba(51, 37, 29, 0.07)',
      },
    },
  },
  plugins: [],
};
