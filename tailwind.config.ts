import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        ink: "#101B2D",
        "ink-soft": "#4B5768",
        paper: "#EEF1EF",
        surface: "#FFFFFF",
        line: "#DCE1DE",
        verify: {
          DEFAULT: "#0E7C6B",
          soft: "#E3F3EF",
        },
        warn: {
          DEFAULT: "#B76E00",
          soft: "#FBEEDC",
        },
        fail: {
          DEFAULT: "#B33A3A",
          soft: "#F8E7E5",
        },
        scan: {
          DEFAULT: "#2F8F8A",
          soft: "#E4F1F0",
        },
      },
      fontFamily: {
        sans: ["var(--font-plex-thai)", "sans-serif"],
        mono: ["var(--font-plex-mono)", "monospace"],
      },
      keyframes: {
        scanline: {
          "0%": { transform: "translateY(0%)" },
          "50%": { transform: "translateY(calc(100% - 2px))" },
          "100%": { transform: "translateY(0%)" },
        },
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        scanline: "scanline 2.2s ease-in-out infinite",
        "fade-up": "fade-up 0.4s ease-out both",
      },
    },
  },
  plugins: [],
};

export default config;
