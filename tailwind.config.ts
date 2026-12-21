import type { Config } from "tailwindcss";

/**
 * Jaeiro design tokens — source of truth: public/brand/brand-colors.json + docs/04-design-system.md
 * Primary brand: orange #F2620E on a warm cream canvas (#FFF5EC). RTL-first, Persian (Vazirmatn).
 * The `ink` ramp is intentionally warm (brown-grey) so the whole UI inherits the brand's warmth.
 * Light/dark values live in globals.css (:root / [data-theme="dark"]).
 */
/** A themeable colour: CSS variable with RGB channels, so `/<alpha>` modifiers work. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;
const ramp = (name: string, steps: number[]) => Object.fromEntries(steps.map((n) => [n, v(`${name}-${n}`)]));

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  // Theme is chosen by the visitor (ThemeToggle) or follows the OS; the inline script in
  // layout.tsx sets <html data-theme> before first paint, so there is no flash.
  darkMode: ["selector", '[data-theme="dark"]'],
  theme: {
    extend: {
      colors: {
        // Themeable tokens are CSS variables holding RGB channels (globals.css), so opacity
        // modifiers like `bg-ink-900/70` keep working. The dark theme redefines the variables
        // on <html data-theme="dark">: neutrals and soft tints invert, strong brand stays.
        brand: ramp("brand", [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
        accent: "#C86A4A", // brand-colors: accent
        leaf: ramp("leaf", [50, 100, 300, 500, 600, 700]),
        sky: ramp("sky", [50, 100, 500, 600]),
        ink: ramp("ink", [50, 100, 200, 300, 400, 500, 600, 700, 800, 900]),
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
        surface: v("surface"),
        "surface-warm": v("surface-warm"),
        muted: v("muted"),
        canvas: v("canvas"),
        // Always-dark (does not change with the theme): overlays on photos, toasts.
        night: "#1F1812",
        // home map hero: its own neutrals, light or dark with the site theme (globals.css .jh-scope)
        hero: { DEFAULT: v("hero"), panel: v("hero-panel"), fg: v("hero-fg") },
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
        card: "var(--shadow-card)",
        pop: "var(--shadow-pop)",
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
