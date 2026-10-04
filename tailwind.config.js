/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#eef9fb',
          100: '#d5f0f5',
          200: '#aee1eb',
          300: '#77cad9',
          400: '#3faabb',
          500: '#248fa3',
          600: '#1f738a',
          700: '#1e5d71',
          800: '#1f4d5d',
          900: '#1e414f',
        },
        accent: {
          50: '#f0fdf9',
          100: '#ccfbf1',
          500: '#14b8a6',
          600: '#0d9488',
          700: '#0f766e',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 24px -4px rgba(15, 118, 110, 0.08)',
      },
    },
  },
  plugins: [],
};
