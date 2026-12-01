// ╔══════════════════════════════════════════════════════════════╗
// ║  DEMON AI // Tailwind CSS Configuration                      ║
// ║  Developed & Maintained by Nappier Girl                    ║
// ╚══════════════════════════════════════════════════════════════╝

/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
    './app/**/*.{js,jsx,ts,tsx}',
  ],
  theme: {
    extend: {
      colors: {
        demon: {
          DEFAULT: '#ff2e63',
          dark: '#0f0e17',
          surface: '#1a1824',
          border: '#2a273d',
        },
      },
    },
  },
  plugins: [],
};
