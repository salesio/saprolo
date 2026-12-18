/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./index.html",
    "./quote.html",
    "./tracking.html",
    "./accept.html",
    "./admin/**/*.html",
    "./assets/booking.js",
    "./assets/tracking.js",
    "./assets/accept.js",
    "./admin/**/*.js"
  ],
  corePlugins: {
    // SAPROLO defines its own centered .container in assets/style.css
    container: false
  },
  theme: {
    extend: {
      colors: {
        navy: "#0a2a66",
        brand: "#1560d4",
        sky: "#2fa4ff",
        green: "#2fae3a",
        lime: "#7ed321",
        ink: "#0f1b33",
        muted: "#5b6b85",
        soft: "#f5f8fc",
        line: "#e3e9f2"
      },
      fontFamily: {
        sans: ["Poppins", "system-ui", "sans-serif"],
        head: ["\"Plus Jakarta Sans\"", "sans-serif"]
      },
      boxShadow: {
        card: "0 18px 50px -20px rgba(10,42,102,.35)"
      }
    }
  },
  plugins: []
};
