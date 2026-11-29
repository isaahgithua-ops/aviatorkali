
import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './app/**/*.{ts,tsx}',
    './components/**/*.{ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        'game-green': '#22c55e',
        'game-red': '#ef4444',
        'game-yellow': '#eab308',
        'game-grey': '#6b7280',
        'game-dark': '#0f172a',
        'game-dark-2': '#1e293b',
      },
    },
  },
  plugins: [],
};

export default config;
