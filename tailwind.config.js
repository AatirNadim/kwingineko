import plugin from 'tailwindcss/plugin.js';
import { colorChannels, DEFAULT_THEME_COLORS } from './src/workstationThemes.js';

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: Object.fromEntries(
        Object.keys(DEFAULT_THEME_COLORS).map((token) => [token, `rgb(var(--${token}) / <alpha-value>)`]),
      ),
      fontFamily: {
        display: ['IBM Plex Sans', 'Noto Sans Devanagari', 'Noto Sans JP', 'sans-serif'],
        mono: ['IBM Plex Mono', 'monospace'],
        sans: ['IBM Plex Sans', 'sans-serif'],
      },
      boxShadow: {
        panel: '3px 3px 0 rgb(0 0 0 / 25%)',
        'panel-sm': '2px 2px 0 rgb(0 0 0 / 25%)',
        'panel-lg': '5px 5px 0 rgb(0 0 0 / 30%)',
      },
    },
  },
  plugins: [plugin(({ addBase }) => {
    addBase({
      ':root': Object.fromEntries(
        Object.entries(DEFAULT_THEME_COLORS).map(([token, hex]) => [`--${token}`, colorChannels(hex).join(' ')]),
      ),
    });
  })],
};
