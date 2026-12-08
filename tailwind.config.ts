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
          100: "#fef3c7",
          200: "#fde68a",
          300: "#fcd34d",
          400: "#fbbf24",
          500: "#f59e0b",
          600: "#d97706",
          700: "#b45309",
        },
        coral: {
          300: "#ffb4a3",
          400: "#ff8a70",
          500: "#ff6b57",
          600: "#f04e36",
          700: "#d63d28",
        },
      },
      boxShadow: {
        glow: "0 10px 40px -10px rgba(16, 185, 129, 0.55)",
        "glow-gold": "0 12px 36px -10px rgba(245, 158, 11, 0.55)",
        "glow-coral": "0 12px 36px -10px rgba(255, 107, 87, 0.5)",
        card: "0 8px 30px -12px rgba(2, 44, 34, 0.25)",
        // Layered, premium elevation: tight contact shadow + wide soft one.
        lift: "0 1px 2px rgba(2, 44, 34, 0.07), 0 16px 38px -14px rgba(2, 44, 34, 0.28)",
        panel:
          "0 2px 6px rgba(0, 0, 0, 0.18), 0 28px 60px -18px rgba(1, 26, 19, 0.55)",
        badge:
          "0 6px 18px -6px rgba(2, 44, 34, 0.35), inset 0 1px 0 rgba(255, 255, 255, 0.35)",
      },
    },
  },
  plugins: [],
};

export default config;
