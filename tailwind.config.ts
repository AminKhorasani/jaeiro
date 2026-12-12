import type { Config } from "tailwindcss";

/**
 * Jaeiro design tokens — source of truth: public/brand/brand-colors.json + docs/04-design-system.md
 * Primary brand: orange #F2620E on a warm cream canvas (#FFF5EC). RTL-first, Persian (Vazirmatn).
 * The `ink` ramp is intentionally warm (brown-grey) so the whole UI inherits the brand's warmth.
 */
const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Primary brand (brand-colors.json: primary #F2620E, hover #D94F06, pressed #B94104)
        brand: {
          50: "#FFF0E7", // primary_soft
          100: "#FFE0CC",
          200: "#FFC09A",
          300: "#FF9E67",
          400: "#FF7E37",
          500: "#F2620E", // primary
          600: "#D94F06", // primary_hover
          700: "#B94104", // primary_pressed
          800: "#8A3104",
          900: "#5C2103",
        },
        accent: "#C86A4A", // brand-colors: accent
        // secondary / success (brand success green #3F8F5B)
        leaf: {
          50: "#EAF5EE",
          100: "#D2EBDB",
          300: "#86C79E",
          500: "#3F8F5B",
          600: "#347A4D",
          700: "#27603C",
        },
        // info / map secondary
        sky: {
          50: "#EAF4FB",
          100: "#CCE5F6",
          500: "#1F84C9",
          600: "#176AA3",
        },
        // Warm neutrals — text_primary #1F1F1F, text_secondary #6F6258, border #E8D8C2, muted #F6E8D8
        ink: {
          50: "#FBF7F1",
          100: "#F1E8DB",
          200: "#E8D8C2", // border
          300: "#D2BFA4",
          400: "#A99B88",
          500: "#6F6258", // text_secondary
          600: "#574C43",
          700: "#3C342D",
          800: "#2A2520",
          900: "#1F1F1F", // text_primary
        },
        success: "#3F8F5B",
        warning: "#F4A62A",
        danger: "#D84C3E", // error
        info: "#1F84C9",
        // rating scale (brand-colors)
        rating: {
          good: "#3F8F5B",
          mid: "#F4A62A",
          low: "#D84C3E",
        },
        surface: "#FFFFFF",
        "surface-warm": "#FFF9F2",
        muted: "#F6E8D8",
        canvas: "#FFF5EC", // background
      },
      fontFamily: {
        sans: ["Vazirmatn", "IRANSansX", "system-ui", "Tahoma", "Arial", "sans-serif"],
      },
      borderRadius: {
        // brand-colors radii: button 14px, input 16px, card 24px
        sm: "0.375rem",
        DEFAULT: "0.625rem",
        lg: "0.875rem", // 14px — buttons
        xl: "1rem", // 16px — inputs
        "2xl": "1.25rem",
        "3xl": "1.5rem", // 24px — cards
      },
      boxShadow: {
        card: "0 1px 2px rgba(95,60,20,0.04), 0 6px 20px rgba(95,60,20,0.07)",
        pop: "0 10px 34px rgba(95,60,20,0.14)",
      },
      maxWidth: {
        app: "1200px",
      },
      // Motion tokens (docs/04: 120/200/300ms, cubic-bezier(0.2,0.8,0.2,1)). Keyframes for
      // illustrations live in globals.css; these are the ones used with Tailwind variants.
      keyframes: {
        wiggle: { "0%,100%": { transform: "rotate(0)" }, "25%": { transform: "rotate(-10deg)" }, "75%": { transform: "rotate(10deg)" } },
        "fade-up": { from: { opacity: "0", transform: "translateY(12px)" }, to: { opacity: "1", transform: "none" } },
      },
      animation: {
        wiggle: "wiggle .6s ease-in-out",
        "fade-up": "fade-up .5s cubic-bezier(.2,.8,.2,1) both",
      },
      transitionTimingFunction: {
        brand: "cubic-bezier(.2,.8,.2,1)",
      },
    },
  },
  plugins: [],
};

export default config;
