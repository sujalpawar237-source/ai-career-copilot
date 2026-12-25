/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#eef4ff',
          100: '#dce7ff',
          200: '#c0d4ff',
          300: '#94b8ff',
          400: '#6190ff',
          500: '#3b62f6',
          600: '#2547e8',
          700: '#1d36c4',
          800: '#1e31a0',
          900: '#1e2d7d'
        },
        surface: {
          light: '#f7f8fb',
          dark: '#0b0d12'
        }
      },
      boxShadow: {
        card: '0 1px 2px rgba(15, 23, 42, 0.04), 0 8px 24px rgba(15, 23, 42, 0.05)'
      }
    }
  },
  plugins: []
};
