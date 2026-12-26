/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        sand: {
          50: '#FFFDF9',
          100: '#F5F0E8',
          200: '#EAE0D2',
          300: '#E4D8C8',
          400: '#D6C2A8',
        },
        espresso: {
          500: '#A07855',
          600: '#6F4E37',
          700: '#5C3F2B',
          800: '#493323',
          900: '#33251D',
        },
        taupe: {
          500: '#817366',
          600: '#6B5E52',
        },
        sage: {
          50: '#EEF3EE',
          200: '#C7D6C9',
          700: '#4D6B53',
        },
        ochre: {
          50: '#F7EFE1',
          200: '#E5D0AD',
          700: '#946828',
        },
        terracotta: {
          50: '#F7EBE8',
          200: '#E3BFB8',
          700: '#9E4737',
        },
      },
      fontFamily: {
        sans: ['DM Sans', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
      boxShadow: {
        card: '0 1px 2px 0 rgba(51, 37, 29, 0.04)',
        'card-hover': '0 4px 12px -2px rgba(51, 37, 29, 0.07)',
      },
    },
  },
  plugins: [],
};
