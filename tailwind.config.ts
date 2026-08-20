import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        bg: "#05070a",
        panel: "#0b0f14",
        panel2: "#0f1620",
        border: "#1c2833",
        neon: "#00ffb2",
        neon2: "#00e5ff",
        alert: "#ff2e63",
        warn: "#ffb800",
        ink: "#c8d6e0",
        inkdim: "#6b7c8c"
      },
      fontFamily: {
        mono: ["'JetBrains Mono'", "'Fira Code'", "ui-monospace", "SFMono-Regular", "monospace"],
        display: ["'Orbitron'", "sans-serif"]
      },
      boxShadow: {
        neon: "0 0 6px rgba(0,255,178,0.5), 0 0 24px rgba(0,255,178,0.15)",
        neon2: "0 0 6px rgba(0,229,255,0.5), 0 0 24px rgba(0,229,255,0.15)",
        alert: "0 0 6px rgba(255,46,99,0.5), 0 0 24px rgba(255,46,99,0.2)"
      },
      keyframes: {
        scan: { "0%": { transform: "translateY(-100%)" }, "100%": { transform: "translateY(100%)" } },
        blink: { "0%,100%": { opacity: "1" }, "50%": { opacity: "0.3" } },
        pulseglow: { "0%,100%": { boxShadow: "0 0 6px rgba(0,255,178,0.4)" }, "50%": { boxShadow: "0 0 24px rgba(0,255,178,0.9)" } }
      },
      animation: {
        scan: "scan 3s linear infinite",
        blink: "blink 1.4s ease-in-out infinite",
        pulseglow: "pulseglow 2s ease-in-out infinite"
      }
    }
  },
  plugins: []
};
export default config;
