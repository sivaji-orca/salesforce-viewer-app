/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/renderer/src/**/*.{js,ts,jsx,tsx}', './src/renderer/index.html'],
  theme: {
    extend: {
      colors: {
        sf: {
          bg:      '#0A0C10',
          bar:     '#0D0F14',
          sidebar: '#0F1218',
          surface: '#13161D',
          panel:   '#171B24',
          border:  '#1D2232',
          text:    '#7A8399',
          muted:   '#444D66',
          white:   '#E0E4F0',
          blue:    '#1589EE',
          green:   '#3FB950',
          red:     '#F85149',
          yellow:  '#D29922',
          purple:  '#BC8CFF'
        }
      },
      keyframes: {
        'fade-in': { from: { opacity: '0', transform: 'translateY(4px)' }, to: { opacity: '1', transform: 'translateY(0)' } }
      },
      animation: { 'fade-in': 'fade-in 0.18s ease-out' }
    }
  },
  plugins: []
}
