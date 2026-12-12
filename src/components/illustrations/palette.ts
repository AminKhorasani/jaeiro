/**
 * Illustration palette — strictly the brand tokens (public/brand/brand-colors.json +
 * tailwind.config.ts). Illustrations never introduce new hues, so the brand identity
 * stays intact: orange primary, terracotta accent, warm cream neutrals, brand green.
 */
export const C = {
  brand50: "#FFF0E7",
  brand100: "#FFE0CC",
  brand200: "#FFC09A",
  brand300: "#FF9E67",
  brand400: "#FF7E37",
  brand500: "#F2620E",
  brand600: "#D94F06",
  brand700: "#B94104",
  brand800: "#8A3104",
  accent: "#C86A4A",
  canvas: "#FFF5EC",
  surfaceWarm: "#FFF9F2",
  border: "#E8D8C2",
  muted: "#F6E8D8",
  ink100: "#F1E8DB",
  ink300: "#D2BFA4",
  ink400: "#A99B88",
  ink500: "#6F6258",
  ink900: "#1F1F1F",
  leaf: "#3F8F5B",
  leaf50: "#EAF5EE",
  warning: "#F4A62A",
  danger: "#D84C3E",
} as const;
