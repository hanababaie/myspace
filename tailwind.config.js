import animate from "tailwindcss-animate";

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ["class"],
  content: ["./index.html", "./src/**/*.{ts,tsx,js,jsx}"],
  theme: {
    extend: {
      opacity: Object.fromEntries(Array.from({ length: 101 }, (_, i) => [i, `${i / 100}`])),
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      colors: {
        background: "var(--bg)",
        foreground: "var(--ink)",
        card: { DEFAULT: "var(--surface)", foreground: "var(--ink)" },
        popover: { DEFAULT: "var(--surface)", foreground: "var(--ink)" },
        primary: { DEFAULT: "var(--brand)", foreground: "var(--brand-ink)" },
        secondary: { DEFAULT: "var(--soft)", foreground: "var(--ink)" },
        muted: { DEFAULT: "var(--muted)", foreground: "var(--muted)" },
        accent: { DEFAULT: "var(--soft)", foreground: "var(--ink)" },
        destructive: { DEFAULT: "var(--danger)", foreground: "#ffffff" },
        border: "var(--line)",
        input: "var(--line)",
        ring: "var(--brand)",
        surface: "var(--surface)",
        ink: "var(--ink)",
        brand: "var(--brand)",
        brandink: "var(--brand-ink)",
        gold: "var(--gold)",
        line: "var(--line)",
        soft: "var(--soft)",
        danger: "var(--danger)",
        chart: {
          1: "var(--brand)",
          2: "var(--gold)",
          3: "var(--muted)",
          4: "var(--ink)",
          5: "var(--line)",
        },
      },
      fontFamily: {
        heading: ["var(--font-heading)"],
        body: ["var(--font-body)"],
        display: ["var(--font-display)"],
        fa: ["var(--font-fa)"],
        mono: ["var(--font-mono)"],
      },
      keyframes: {
        "accordion-down": { from: { height: "0" }, to: { height: "var(--radix-accordion-content-height)" } },
        "accordion-up": { from: { height: "var(--radix-accordion-content-height)" }, to: { height: "0" } },
        float: {
          "0%, 100%": { transform: "translateY(0px) rotate(0deg)" },
          "50%": { transform: "translateY(-6px) rotate(3deg)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        float: "float 7s ease-in-out infinite",
      },
    },
  },
  plugins: [animate],
};
