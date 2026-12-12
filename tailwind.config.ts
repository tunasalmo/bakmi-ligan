import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F4EFE6",
        card: "#FBF8F1",
        ink: "#17150F",
        muted: "#6B6355",
        line: "rgba(23,21,15,0.16)",
        accent: "#B0391C",
        accentSoft: "#F0DCD3",
        olive: "#4E6B3C",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "3px",
      },
      boxShadow: {
        soft: "0 1px 0 rgba(23,21,15,0.06), 0 8px 24px -18px rgba(23,21,15,0.55)",
      },
    },
  },
  plugins: [],
};

export default config;
