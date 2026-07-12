/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink: '#1a1c22',
        paper: '#ffffff',
        accent: '#2451c4',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        report: ['"Times New Roman"', 'Times', 'serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
};
