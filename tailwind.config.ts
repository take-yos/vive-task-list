import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        surface: '#0f172a',
        accent: '#38bdf8',
        warning: '#facc15'
      }
    }
  },
  plugins: []
};

export default config;
