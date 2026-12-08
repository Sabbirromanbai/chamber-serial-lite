import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: {
        // Baloo Da 2: headings + every number (chunky, clear Bengali digits)
        display: ["var(--font-display)", "sans-serif"],
        num: ["var(--font-display)", "sans-serif"],
        // Hind Siliguri: body text
        body: ["var(--font-body)", "sans-serif"],
      },
      colors: {
        gold: {
          300: "#fcd34d",
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
        },
        coral: {
          400: "#ff8a70",
          500: "#ff6b57",
          600: "#f04e36",
        },
      },
      boxShadow: {
        glow: "0 10px 40px -10px rgba(16, 185, 129, 0.55)",
        card: "0 8px 30px -12px rgba(2, 44, 34, 0.25)",
      },
    },
  },
  plugins: [],
};

export default config;
