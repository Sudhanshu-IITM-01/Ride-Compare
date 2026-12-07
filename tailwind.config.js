/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  darkMode: 'class',
  theme: {
    extend: {
      fontFamily: {
        display: ['Sora', 'system-ui', 'sans-serif'],
        sans: ['Inter', 'system-ui', 'sans-serif'],
      },
      colors: {
        ink: '#0E111B',
        surface: {
          DEFAULT: '#161B29',
          elevated: '#1C2232',
        },
        marigold: '#FFB238',
        muted: '#8C93A8',
      },
    },
  },
  plugins: [],
};
