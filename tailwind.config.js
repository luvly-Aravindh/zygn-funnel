/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './audit.html', './thanks.html', './src/**/*.{js,jsx,html}'],
  // The pages ship their own resets. Tailwind's reset is disabled so utilities
  // are available without changing a single pixel of the existing design.
  corePlugins: { preflight: false },
  theme: {
    extend: {
      colors: {
        ink: '#0F1419',
        paper: '#FAFAF7',
        teal: '#2E8B7C',
        rust: '#D04E2A',
        yellow: '#E8A82E',
        maroon: '#9B3621',
        news: '#1a4fa3', // editorial accent
      },
      fontFamily: {
        playfair: ['"Playfair Display"', 'serif'],
        sourceserif: ['"Source Serif 4"', 'Georgia', 'serif'],
        inter: ['Inter', 'system-ui', 'sans-serif'],
        caveat: ['Caveat', 'cursive'],
        roboto: ['Roboto', 'Arial', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
