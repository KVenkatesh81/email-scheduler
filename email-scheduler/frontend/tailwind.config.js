/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Exact palette from the design spec — named tokens so components
        // never hardcode a raw hex.
        brand: {
          DEFAULT: "#1FA463", // primary green (buttons, active nav)
          dark: "#178650",
        },
        mint: "#E8F5EE", // active/hover background tint
        status: {
          scheduled: "#F59E0B", // orange pill
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};