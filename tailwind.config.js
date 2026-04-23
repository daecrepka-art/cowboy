/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      colors: {
        sand: {
          50: "#faf3e4",
          100: "#f1e4c0",
          200: "#e6cd91",
          300: "#d8b260",
          400: "#c99a3b",
          500: "#b07d27",
          600: "#8c5d1c",
          700: "#6b4517",
          800: "#4a2f12",
          900: "#2c1b0a",
        },
        rust: {
          300: "#e5935e",
          400: "#d27041",
          500: "#b9532a",
          600: "#963d1f",
          700: "#712c16",
          800: "#4c1d0e",
        },
        leather: {
          400: "#6a4223",
          500: "#4f2f18",
          600: "#3a210f",
          700: "#2a1709",
          800: "#1b0e05",
          900: "#0f0803",
        },
        ember: "#ff7a2a",
        gold: "#e8b44c",
      },
      fontFamily: {
        slab: ['"Rye"', '"Smokum"', '"IM Fell English SC"', 'Georgia', 'serif'],
        wanted: ['"Smokum"', '"Rye"', 'Georgia', 'serif'],
        body: ['"Inter"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'Menlo', 'monospace'],
      },
      boxShadow: {
        ember: "0 0 35px -5px rgba(255,122,42,.55), 0 0 80px -20px rgba(232,180,76,.35)",
        sunk: "inset 0 2px 0 rgba(255,255,255,.04), inset 0 -12px 30px rgba(0,0,0,.55), 0 20px 40px -25px rgba(0,0,0,.8)",
        poster: "0 20px 60px -20px rgba(0,0,0,.9), 0 0 0 1px rgba(138,88,36,.35)",
      },
      keyframes: {
        flicker: {
          "0%,100%": { opacity: "1" },
          "45%": { opacity: ".85" },
          "55%": { opacity: "1" },
          "70%": { opacity: ".92" },
        },
        dust: {
          "0%": { transform: "translate3d(-10%,0,0)", opacity: "0" },
          "30%": { opacity: ".45" },
          "100%": { transform: "translate3d(110%,-20px,0)", opacity: "0" },
        },
        swing: {
          "0%,100%": { transform: "rotate(-1.2deg)" },
          "50%": { transform: "rotate(1.2deg)" },
        },
        spark: {
          "0%": { transform: "translate3d(0,0,0) scale(1)", opacity: ".9" },
          "100%": { transform: "translate3d(0,-60px,0) scale(.2)", opacity: "0" },
        },
      },
      animation: {
        flicker: "flicker 3.5s infinite",
        dust: "dust 14s linear infinite",
        swing: "swing 6s ease-in-out infinite",
        spark: "spark 2.8s ease-out infinite",
      },
    },
  },
  plugins: [],
};
