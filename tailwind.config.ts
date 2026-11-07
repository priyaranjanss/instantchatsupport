import type { Config } from "tailwindcss";

/** Brand palette — imported by chatbot defaults, sparklines and site settings. */
export const brand = {
  blue: "#436CF4",
  "blue-light": "#6B8BF7",
  "blue-dark": "#2D4FD6",
  navy: "#172554",
  yellow: "#FACC15",
  "yellow-light": "#FDE047",
  "yellow-dark": "#EAB308",
  cyan: "#22D2EE",
  "cyan-light": "#67E8F9",
  "cyan-dark": "#06B6D4",
  purple: "#885DF6",
  "purple-light": "#A78BFA",
  "purple-dark": "#6A3FD4",
  violet: "#8B5CF6",
  "violet-light": "#C4B5FD",
  "violet-dark": "#6D28D9",
  emerald: "#10B981",
  "emerald-light": "#34D399",
  "emerald-dark": "#0E9E6E",
  green: "#3ECD73",
  "green-light": "#86EFAC",
  "green-dark": "#22C55E",
  teal: "#0E9E6E",
  "teal-light": "#2DD4BF",
  "teal-dark": "#0F766E",
  amber: "#F59E0B",
  "amber-light": "#FCD34D",
  "amber-dark": "#D97706",
  orange: "#F59E0B",
  "orange-light": "#FBBF24",
  "orange-dark": "#D97706",
  pink: "#EC4899",
  "pink-light": "#F9A8D4",
  "pink-dark": "#BE185D",
} as const;

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    screens: {
      xs: "480px",
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
      "2xl": "1536px",
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "ui-sans-serif", "system-ui", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
      colors: {
        border: "hsl(var(--border) / <alpha-value>)",
        input: "hsl(var(--input) / <alpha-value>)",
        ring: "hsl(var(--ring) / <alpha-value>)",
        background: "hsl(var(--background) / <alpha-value>)",
        foreground: "hsl(var(--foreground) / <alpha-value>)",
        primary: {
          DEFAULT: "hsl(var(--primary) / <alpha-value>)",
          foreground: "hsl(var(--primary-foreground) / <alpha-value>)",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary) / <alpha-value>)",
          foreground: "hsl(var(--secondary-foreground) / <alpha-value>)",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive) / <alpha-value>)",
          foreground: "hsl(var(--destructive-foreground) / <alpha-value>)",
        },
        muted: {
          DEFAULT: "hsl(var(--muted) / <alpha-value>)",
          foreground: "hsl(var(--muted-foreground) / <alpha-value>)",
        },
        accent: {
          DEFAULT: "hsl(var(--accent) / <alpha-value>)",
          foreground: "hsl(var(--accent-foreground) / <alpha-value>)",
        },
        popover: {
          DEFAULT: "hsl(var(--popover) / <alpha-value>)",
          foreground: "hsl(var(--popover-foreground) / <alpha-value>)",
        },
        card: {
          DEFAULT: "hsl(var(--card) / <alpha-value>)",
          foreground: "hsl(var(--card-foreground) / <alpha-value>)",
        },
        navy: {
          DEFAULT: "#172554",
          light: "#1E3170",
          dark: "#0F1A3D",
        },
        brand,
        "primary-yellow": "#FACC15",
        "surface-deep": "#172554",
      },
      /* Corners stay small: nothing above 8px except full pills/avatars. */
      borderRadius: {
        none: "0",
        sm: "4px",
        DEFAULT: "6px",
        md: "6px",
        lg: "8px",
        xl: "8px",
        "2xl": "8px",
        "3xl": "8px",
        full: "9999px",
      },
      boxShadow: {
        xs: "0 1px 2px rgba(15, 23, 42, 0.04)",
        sm: "0 1px 2px rgba(15, 23, 42, 0.05)",
        DEFAULT: "0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)",
        md: "0 4px 12px -2px rgba(15, 23, 42, 0.08)",
        lg: "0 12px 32px -8px rgba(15, 23, 42, 0.16)",
        xl: "0 20px 48px -12px rgba(15, 23, 42, 0.22)",
        "2xl": "0 24px 64px -16px rgba(15, 23, 42, 0.28)",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        typing: {
          "0%, 100%": { opacity: "0.3" },
          "50%": { opacity: "1" },
        },
        "fade-in": {
          from: { opacity: "0", transform: "translateY(4px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        typing: "typing 1.5s ease-in-out infinite",
        "fade-in": "fade-in 0.2s ease-out",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};

export default config;
