import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./hooks/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        neon: {
          green: "#00ff87",
          yellow: "#ffe600",
          pink: "#ff2d78",
          cyan: "#00d4ff",
          purple: "#bf5fff",
          orange: "#ff6b00",
        },
        dark: {
          bg: "#080810",
          card: "#0e0e1a",
          border: "#1a1a2e",
          surface: "#12121f",
        },
      },
      fontFamily: {
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      animation: {
        "pulse-neon": "pulse-neon 2s ease-in-out infinite",
        "glow-text": "glow-text 3s ease-in-out infinite",
        "spin-slow": "spin 3s linear infinite",
        "ticker": "ticker 0.5s ease-in-out",
        "slide-up": "slide-up 0.3s ease-out",
        "fade-in": "fade-in 0.4s ease-out",
        "winner-pop": "winner-pop 0.6s cubic-bezier(0.175, 0.885, 0.32, 1.275)",
      },
      keyframes: {
        "pulse-neon": {
          "0%, 100%": { boxShadow: "0 0 5px #00ff87, 0 0 20px #00ff8740" },
          "50%": { boxShadow: "0 0 10px #00ff87, 0 0 40px #00ff8760, 0 0 80px #00ff8720" },
        },
        "glow-text": {
          "0%, 100%": { textShadow: "0 0 8px #00ff87, 0 0 20px #00ff8760" },
          "50%": { textShadow: "0 0 16px #00ff87, 0 0 40px #00ff87, 0 0 80px #00ff8740" },
        },
        "slide-up": {
          from: { transform: "translateY(20px)", opacity: "0" },
          to: { transform: "translateY(0)", opacity: "1" },
        },
        "fade-in": {
          from: { opacity: "0" },
          to: { opacity: "1" },
        },
        "winner-pop": {
          "0%": { transform: "scale(0.5)", opacity: "0" },
          "70%": { transform: "scale(1.1)" },
          "100%": { transform: "scale(1)", opacity: "1" },
        },
        "ticker": {
          "0%": { transform: "translateY(-100%)", opacity: "0" },
          "100%": { transform: "translateY(0)", opacity: "1" },
        },
      },
      dropShadow: {
        neon: "0 0 8px #00ff87",
        "neon-yellow": "0 0 8px #ffe600",
        "neon-pink": "0 0 8px #ff2d78",
      },
    },
  },
  plugins: [],
};

export default config;
