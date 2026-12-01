/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        isro: {
          navy: '#071120',
          panel: '#0f1c31',
          border: '#1f3354',
          saffron: '#f97316',
          cyan: '#06b6d4'
        }
      }
    }
  },
  plugins: []
};
