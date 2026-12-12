/**
 * Illustrated covers for places that have no real photo yet.
 *
 * The placeholder SVGs in /public/placeholders are transparent "stickers". A card picks
 *   1. the artwork that best matches the place (a pizzeria gets a pizza, not the generic
 *      fast-food burger) from its tags, falling back to its vendor type, and
 *   2. a warm background tint, chosen deterministically from the slug,
 * so a grid of photo-less places still looks varied instead of repeating one image.
 * Everything stays inside the brand palette. Real photos pass through untouched.
 */

/** Tailwind classes must appear literally so the compiler keeps them. */
const TINTS = ["bg-brand-50", "bg-surface-warm", "bg-muted", "bg-leaf-50", "bg-brand-100"] as const;

/** Tag name (fa) → artwork. First match wins, so order = priority. */
const TAG_ART: [string, string][] = [
  ["پیتزا", "pizza"],
  ["برگر", "fast_food"],
  ["صبحانه", "breakfast"],
  ["بستنی", "juice_ice_cream"],
  ["قهوه", "cafe"],
  ["غذای ایرانی", "restaurant"],
];

const TYPE_ART: Record<string, string> = {
  restaurant: "restaurant",
  cafe: "cafe",
  fast_food: "fast_food",
  juice_ice_cream: "juice_ice_cream",
};

function hash(input: string): number {
  let h = 0;
  for (let i = 0; i < input.length; i++) h = (h * 31 + input.charCodeAt(i)) >>> 0;
  return h;
}

export function isPlaceholder(url?: string | null): boolean {
  return !url || url.startsWith("/placeholders/");
}

/** Deterministic warm tint for any entity (vendor, event, collection). */
export function tintFor(seed: string): string {
  return TINTS[hash(seed) % TINTS.length];
}

export type Cover = { src: string; tint: string; illustrated: boolean };

export function vendorCover(v: { slug: string; image?: string | null; vendor_type: string; tags?: string[] }): Cover {
  if (!isPlaceholder(v.image)) return { src: v.image as string, tint: "bg-ink-100", illustrated: false };
  const byTag = TAG_ART.find(([tag]) => v.tags?.some((t) => t.includes(tag)))?.[1];
  const art = byTag ?? TYPE_ART[v.vendor_type] ?? "generic";
  return { src: `/placeholders/${art}.svg`, tint: tintFor(v.slug), illustrated: true };
}

/**
 * Small square version of a self-hosted vendor photo (generated next to it as `-sm.jpg`),
 * for map markers and avatars. Any other URL is returned unchanged.
 */
export function thumbFor(url: string): string {
  return /^\/photos\/vendors\/[^/]+\.jpg$/.test(url) && !url.endsWith("-sm.jpg") ? url.replace(/\.jpg$/, "-sm.jpg") : url;
}

/** Signature colour per vendor type — used for map markers and the legend. */
export const TYPE_COLOR: Record<string, string> = {
  restaurant: "#F2620E",
  cafe: "#8A5A3B",
  fast_food: "#D84C3E",
  juice_ice_cream: "#3F8F5B",
};

export function simpleCover(slug: string, image: string | null | undefined, fallback: "event" | "collection"): Cover {
  if (!isPlaceholder(image)) return { src: image as string, tint: "bg-ink-100", illustrated: false };
  return { src: image ?? `/placeholders/${fallback}.svg`, tint: tintFor(slug), illustrated: true };
}
