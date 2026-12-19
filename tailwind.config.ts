import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        rose: "#D9587C",
        wine: "#8E3050",
        ink: "#1E1216",
        crimson: "#9E1B3E",
        "crimson-dark": "#C8506D",
        gold: "#DDA84E",
        paper: "#F4EDEC",
        card: "#FFFDFC",
        "card-2": "#F7EFEC",
        "ink-2": "#57434A",
        muted: "#7A656B",
        line: "rgba(24, 14, 17, 0.13)",
        "page-dark": "#100B0D",
        "card-dark": "#1B1215",
        green: "#2E9E6B",
        amber: "#C98A2E",
        red: "#D14343",
        bg: "rgb(var(--bg-rgb) / <alpha-value>)",
        surface: "rgb(var(--surface-rgb) / <alpha-value>)",
        "surface-2": "rgb(var(--surface-2-rgb) / <alpha-value>)",
        fg: "rgb(var(--fg-rgb) / <alpha-value>)",
        "fg-2": "rgb(var(--fg-2-rgb) / <alpha-value>)",
        border: "var(--border)",
        accent: "rgb(var(--accent-rgb) / <alpha-value>)",
      },
      fontFamily: {
        sans: ['"General Sans"', "system-ui", "-apple-system", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
        mono: ['"JetBrains Mono"', "ui-monospace", "monospace"],
      },
      borderRadius: {
        card: "22px",
        sidebar: "28px",
        control: "12px",
        pill: "999px",
        phone: "26px",
      },
      boxShadow: {
        card: "var(--shadow-card)",
        floating: "var(--shadow-floating)",
        sidebar: "var(--shadow-sidebar)",
      },
      fontSize: {
        nav: ["14.5px", { lineHeight: "1.35" }],
        body: ["13.5px", { lineHeight: "1.5" }],
        small: ["12px", { lineHeight: "1.45" }],
        caption: ["11.5px", { lineHeight: "1.4" }],
        label: ["10.5px", { lineHeight: "1.2", letterSpacing: "0.13em" }],
      },
    },
  },
  plugins: [],
};

export default config;
