/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        // Poppins as the primary font across the whole app
        sans: ['Poppins', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      colors: {
        // Brand colours defined once here for the entire app
        brand: {
          DEFAULT: '#11B0B6', // Highlights, icons, charts, selected tabs
          light: '#5AC5BE',   // Small accents
          dark: '#0C655C',    // Sidebar, primary buttons with white text, headings
          soft: '#E8F7F7',    // Selected rows and cards
        },
        page: '#F4F4F4',      // Main page background
        surface: '#FFFFFF',   // Card background
        ink: '#1F2937',       // Primary text
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0', transform: 'translateY(6px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
      },
    },
  },
  plugins: [],
};
