/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        warmwhite: '#FAFAF6',
        cream: '#E9EDE2',
        sage: '#B9CFB8',
        darktext: '#24302A',
        softgray: '#E2E6DF',
        xpluna: {
          blue: '#0055EA',
          header: '#225AD7',
          darkblue: '#113E9F',
          startgreen: '#388E3C',
          taskbar: '#245EDC',
          winbg: '#ECE9D8',
          border: '#0055EA'
        }
      },
      fontFamily: {
        pixel: ['"Pixelify Sans"', '"Silkscreen"', 'monospace'],
        heading: ['"Plus Jakarta Sans"', 'Tahoma', 'sans-serif'],
        body: ['"Inter"', 'Tahoma', '"Segoe UI"', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'monospace'],
      },
    },
  },
  plugins: [],
}
