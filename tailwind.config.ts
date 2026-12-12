import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F5EEE4",
        card: "#FFFAF4",
        ink: "#38261B",
        muted: "#826F5E",
        line: "rgba(80,52,33,0.16)",
        accent: "#8B5E3C",
        accentSoft: "#EAD9C9",
        olive: "#58704A",
      },
      fontFamily: {
        display: ["var(--font-display)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
      borderRadius: {
        card: "16px",
      },
      boxShadow: {
        soft: "0 1px 0 rgba(80,52,33,0.06), 0 8px 24px -18px rgba(80,52,33,0.55)",
      },
    },
  },
  plugins: [],
};

export default config;
