import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        paper: "rgb(var(--c-paper) / <alpha-value>)",
        surface: "rgb(var(--c-surface) / <alpha-value>)",
        soft: "rgb(var(--c-soft) / <alpha-value>)",
        ink: {
          DEFAULT: "rgb(var(--c-ink) / <alpha-value>)",
          soft: "rgb(var(--c-ink-soft) / <alpha-value>)",
          muted: "rgb(var(--c-muted) / <alpha-value>)"
        },
        line: {
          DEFAULT: "rgb(var(--c-line) / <alpha-value>)",
          strong: "rgb(var(--c-line-strong) / <alpha-value>)"
        },
        accent: {
          DEFAULT: "rgb(var(--c-accent) / <alpha-value>)",
          strong: "rgb(var(--c-accent-strong) / <alpha-value>)",
          soft: "rgb(var(--c-accent-soft) / <alpha-value>)"
        },
        danger: {
          DEFAULT: "rgb(var(--c-danger) / <alpha-value>)",
          contrast: "rgb(var(--c-danger-contrast) / <alpha-value>)",
          soft: "rgb(var(--c-danger-soft) / <alpha-value>)"
        }
      },
      fontFamily: {
        sans: [
          "var(--font-inter)",
          "Inter",
          "ui-sans-serif",
          "system-ui",
          "sans-serif"
        ],
        mono: [
          "var(--font-plex-mono)",
          "IBM Plex Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "monospace"
        ]
      },
      boxShadow: {
        glow: "0 12px 34px rgb(var(--c-accent) / 0.16)",
        lift: "0 20px 50px rgb(var(--c-ink) / 0.10)",
        panel: "0 28px 80px rgb(var(--c-ink) / 0.08)"
      }
    }
  },
  plugins: []
};

export default config;
