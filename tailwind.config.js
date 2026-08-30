/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
        serif: ['Playfair Display', 'serif'],
      },
      colors: {
        brand: {
          dark: '#0f1115',
          light: '#f5f5f4',
          accent: '#bfa15f',
          surface: '#1c1e24'
        }
      }
    },
  },
  plugins: [],
}
