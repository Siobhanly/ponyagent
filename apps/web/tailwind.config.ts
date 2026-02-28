import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}"
  ],
  theme: {
    extend: {
      colors: {
        bg: "hsl(var(--bg))",
        panel: "hsl(var(--panel))",
        panel2: "hsl(var(--panel-2))",
        accent: "hsl(var(--accent))",
        electric: "hsl(var(--electric))",
        data: "hsl(var(--data))",
        alpha: "hsl(var(--alpha))",
        gold: "hsl(var(--gold))",
        success: "hsl(var(--success))",
        warn: "hsl(var(--warn))",
        text: "hsl(var(--text))",
        mute: "hsl(var(--mute))"
      },
      fontFamily: {
        display: ["Anton", "sans-serif"],
        mono: ["IBM Plex Mono", "monospace"]
      },
      boxShadow: {
        neon: "0 0 24px rgba(6, 224, 255, 0.28)"
      }
    }
  },
  plugins: []
};

export default config;
