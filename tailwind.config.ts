import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./pages/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./app/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: {
        DEFAULT: "1rem", // 16px mobile
        sm: "1rem",
        md: "1.5rem",    // 24px desktop
        lg: "1.5rem",
        xl: "1.5rem",
      },
      screens: {
        "2xl": "1280px", // max container 1280px
      },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-poppins)", "ui-sans-serif", "system-ui", "-apple-system", "sans-serif"],
        poppins: ["var(--font-poppins)", "sans-serif"],
      },
      colors: {
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
          hover: "#EAECEF",
        },
        divider: "#E5E7EB",

        // VIOLA Brand Gold Accent (#C9A227)
        // Used strictly for: logo, active category tile border, section title underlines & tiny accents
        gold: {
          DEFAULT: "#C9A227",
          light: "#DFB83E",
          dark: "#A3821C",
          foreground: "#FFFFFF",
        },

        // Status Pastels
        status: {
          delivered: {
            bg: "#DCFCE7",
            text: "#15803D",
          },
          shipped: {
            bg: "#DBEAFE",
            text: "#1D4ED8",
          },
          new: {
            bg: "#DBEAFE",
            text: "#1D4ED8",
          },
          processing: {
            bg: "#FEF3C7",
            text: "#92400E",
          },
          cancelled: {
            bg: "#FEE2E2",
            text: "#B91C1C",
          },
          instock: "#16A34A",
          lowstock: "#DC2626",
          discount: "#C2410C",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        "2xl": "16px",
        "3xl": "24px",
        full: "9999px",
      },
      boxShadow: {
        none: "none",
        subtle: "0 2px 8px -2px rgba(0, 0, 0, 0.05)",
        floating: "0 10px 30px -5px rgba(0, 0, 0, 0.08)",
      },
      letterSpacing: {
        hero: "0.18em",
        logo: "0.22em",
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
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
      },
    },
  },
  plugins: [
    require("tailwindcss-animate"),
    require("@tailwindcss/typography"),
  ],
};

export default config;
