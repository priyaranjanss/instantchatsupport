import type { Config } from "tailwindcss";

/** Single source of truth for brand palette — each family: base, light, dark */
export const brand = {
  blue: "#436CF4",
  "blue-light": "#6B8BF7",
  "blue-dark": "#2D4FD6",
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
        sans: [
          "var(--font-sans)",
          "ui-sans-serif",
          "system-ui",
          "sans-serif",
        ],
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
        brand,
        "primary-yellow": "#FACC15",
        "surface-deep": "#172554",
      },
      borderRadius: {
        DEFAULT: "var(--radius)",
        sm: "calc(var(--radius) - 2px)",
        md: "var(--radius)",
        lg: "calc(var(--radius) + 2px)",
        xl: "calc(var(--radius) + 4px)",
        "2xl": "calc(var(--radius) + 8px)",
        "3xl": "calc(var(--radius) + 16px)",
      },
      boxShadow: {
        sm: "0 1px 2px rgba(0,0,0,0.04)",
        floating: "0 10px 28px -4px rgba(0,0,0,0.12), 0 3px 8px -1px rgba(0,0,0,0.06)",
        "floating-hover": "0 16px 36px -6px rgba(0,0,0,0.16), 0 5px 10px -2px rgba(0,0,0,0.07)",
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
        gradient: {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%": { backgroundPosition: "100% 50%" },
        },
        float: {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-20px)" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "1", transform: "scale(1)" },
          "50%": { opacity: "0.8", transform: "scale(1.05)" },
        },
        typing: {
          "0%, 100%": { opacity: "0.3" },
          "50%": { opacity: "1" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-1000px 0" },
          "100%": { backgroundPosition: "1000px 0" },
        },
        "bounce-gentle": {
          "0%, 100%": { transform: "translateY(0)" },
          "50%": { transform: "translateY(-10px)" },
        },
        "rotate-slow": {
          from: { transform: "rotate(0deg)" },
          to: { transform: "rotate(360deg)" },
        },
        "message-bubble": {
          "0%": { opacity: "0", transform: "translateY(10px) scale(0.9)" },
          "100%": { opacity: "1", transform: "translateY(0) scale(1)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%": { transform: "translateY(-15px)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        gradient: "gradient 8s ease infinite",
        float: "float 6s ease-in-out infinite",
        "pulse-glow": "pulse-glow 2s ease-in-out infinite",
        typing: "typing 1.5s ease-in-out infinite",
        shimmer: "shimmer 3s infinite",
        "bounce-gentle": "bounce-gentle 3s ease-in-out infinite",
        "rotate-slow": "rotate-slow 20s linear infinite",
        "message-bubble": "message-bubble 0.5s ease-out forwards",
        "float-slow": "float-slow 8s ease-in-out infinite",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};

export default config;
