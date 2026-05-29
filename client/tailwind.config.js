/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: {
          50:  '#fdf2f2',
          100: '#fce4e4',
          200: '#f9c0c0',
          300: '#f49090',
          400: '#ec5555',
          500: '#c0392b',
          600: '#a93226',
          700: '#8b1a1a',
          800: '#6b0f0f',
          900: '#4a0a0a',
        },
      },
    },
  },
  plugins: [],
};
