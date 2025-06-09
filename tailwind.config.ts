/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
    './containers/**/*.{js,ts,jsx,tsx,mdx}'
  ],
  theme: {
    extend: {
      colors: {
        light: {
          primary: "#242424",
          secondary: "#D9D9D9",
          minor: "#F9CF00",
          accent: "#F19F4D"
        },
        dark: {
          primary: "#000000",
          secondary: "#062F4F",
          minor: "#813772",
          accent: "#B82601"
        }
      }
    },
  },
  plugins: [],
}