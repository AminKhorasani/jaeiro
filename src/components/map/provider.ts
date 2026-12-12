/**
 * Map tile providers / styles — ISOLATED ON PURPOSE.
 *
 * MVP policy (approved):
 *  - Free, keyless raster tiles only (OpenStreetMap). No Google Maps, no paid map API.
 *  - No geocoding, no reverse geocoding, no routing service.
 *  - Vendor coordinates come solely from our own database (lat/lng).
 *  - Directions open an external navigation URL built from lat/lng — no routing API call.
 *
 * Google tile styles were removed: they contradict the keyless/no-Google decision,
 * the mt{s}.google.com raster endpoint is undocumented and outside Google's terms for
 * third-party use, and it is unreliable on Iranian networks.
 *
 * To add Neshan / Map.ir (or any keyed provider) later, push another entry into
 * MAP_STYLES reading its key from env in the `url`. Nothing else needs to change —
 * the home map hero (app/_home/HeroMap.tsx) only consumes this module's exports.
 */
export type MapStyle = {
  id: string;
  label: string; // Persian label shown in the switcher
  group: "osm";
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string[];
  /** CSS class put on the tile layer — lets us tint free tiles into the brand palette. */
  className?: string;
  /** Swatch colour shown in the style picker. */
  swatch: string;
};

const OSM_TILES = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";
const OSM_ATTRIBUTION = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>';

/**
 * Carto basemaps were dropped (2026-12): cartocdn.com now serves an "API KEY REQUIRED"
 * tile without a key, which broke every Carto style. All styles below are keyless
 * OpenStreetMap tiles; the brand look comes from CSS filters (.jm-tiles-* in globals.css).
 */
export const MAP_STYLES: MapStyle[] = [
  {
    // Default: OSM tiles softened into the brand's cream/terracotta palette.
    id: "jaeiro",
    label: "گرم جایی‌رو",
    group: "osm",
    url: OSM_TILES,
    subdomains: ["a", "b", "c"],
    attribution: OSM_ATTRIBUTION,
    maxZoom: 19,
    className: "jm-tiles-warm",
    swatch: "#F3DFC8",
  },
  {
    id: "osm",
    label: "استاندارد",
    group: "osm",
    url: OSM_TILES,
    subdomains: ["a", "b", "c"],
    attribution: OSM_ATTRIBUTION,
    maxZoom: 19,
    swatch: "#CFE3C4",
  },
  {
    id: "osm-hot",
    label: "ملایم",
    group: "osm",
    url: "https://{s}.tile.openstreetmap.fr/hot/{z}/{x}/{y}.png",
    subdomains: ["a", "b", "c"],
    attribution: `${OSM_ATTRIBUTION} &copy; OSM France`,
    maxZoom: 19,
    swatch: "#E9E2CF",
  },
  {
    id: "night",
    label: "شب",
    group: "osm",
    url: OSM_TILES,
    subdomains: ["a", "b", "c"],
    attribution: OSM_ATTRIBUTION,
    maxZoom: 19,
    className: "jm-tiles-night",
    swatch: "#2B2622",
  },
];

export const DEFAULT_STYLE_ID = "jaeiro";
// v2: the default changed to the warm style, so earlier saved choices start fresh.
export const MAP_STYLE_STORAGE_KEY = "jaeiro_map_style_v2";

export function getMapStyle(id: string | null | undefined): MapStyle {
  return MAP_STYLES.find((s) => s.id === id) ?? MAP_STYLES.find((s) => s.id === DEFAULT_STYLE_ID)!;
}

/** Tehran default view (used only when there are no markers to fit). */
export const DEFAULT_CENTER: [number, number] = [35.7219, 51.3347];
export const DEFAULT_ZOOM = 12;

/**
 * External directions link built purely from our own lat/lng.
 *
 * This is a plain URL handed to the user's device — not an API call, no key, no
 * request from our servers, and no routing service integration. Mobile browsers
 * hand it to the installed navigation app.
 */
export function directionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}

/** OpenStreetMap alternative for the same purpose (no account, no key). */
export function osmDirectionsUrl(lat: number, lng: number): string {
  return `https://www.openstreetmap.org/directions?to=${lat},${lng}`;
}
