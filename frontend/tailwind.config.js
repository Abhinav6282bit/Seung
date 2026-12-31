/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          black: '#101010',
          red: '#C62828',
          'red-dark': '#9E1F1F',
          gold: '#D4AF37',
          surface: '#F5F5F5',
          charcoal: '#1F2937',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Oswald', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(16,16,16,0.06), 0 1px 2px rgba(16,16,16,0.04)',
        elevated: '0 12px 32px rgba(16,16,16,0.12)',
      },
    },
  },
  plugins: [],
};
