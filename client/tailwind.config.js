/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#0052FF',
        'primary-hover': '#003BB3',
        surface: '#F8FAFC',
        border: '#E2E8F0'
      }
    }
  },
  plugins: []
};
