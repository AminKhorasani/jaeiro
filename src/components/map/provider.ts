/**
 * Map tile providers / styles — ISOLATED ON PURPOSE.
 *
 * The map renders raster tiles through Leaflet. The user can switch between
 * several base styles (Google + OpenStreetMap + Carto). None require an API key:
 *  - Google styles use Google's standard raster tile endpoint (mt{0-3}.google.com/vt).
 *  - OSM / Carto use their public tile servers.
 *
 * No geocoding, no reverse geocoding, no routing, no external map APIs are used.
 * Vendor data comes solely from our own DB (lat/lng). Directions open an external
 * Google Maps URL (see directionsUrl).
 *
 * To add Map.ir / Neshan / a paid (keyed) provider later, just push another entry
 * into MAP_STYLES (read a key from env in its `url`). Nothing else needs to change.
 *
 * ⚠️ Production note: the Google `mt{s}.google.com/vt` tile endpoint is the standard
 * raster endpoint and needs no key, but for a licensed/SLA-backed setup use the
 * official Google Maps Platform (keyed) or a paid provider (MapTiler/Stadia/…).
 */
export type MapStyle = {
  id: string;
  label: string; // Persian label shown in the switcher
  group: "google" | "osm" | "carto";
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string[];
};

export const MAP_STYLES: MapStyle[] = [
  {
    id: "google-roadmap",
    label: "گوگل — استاندارد",
    group: "google",
    url: "https://mt{s}.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&hl=fa",
    subdomains: ["0", "1", "2", "3"],
    attribution: "&copy; Google",
    maxZoom: 20,
  },
  {
    id: "google-satellite",
    label: "گوگل — ماهواره",
    group: "google",
    url: "https://mt{s}.google.com/vt/lyrs=s&x={x}&y={y}&z={z}",
    subdomains: ["0", "1", "2", "3"],
    attribution: "&copy; Google",
    maxZoom: 20,
  },
  {
    id: "google-hybrid",
    label: "گوگل — ترکیبی",
    group: "google",
    url: "https://mt{s}.google.com/vt/lyrs=y&x={x}&y={y}&z={z}&hl=fa",
    subdomains: ["0", "1", "2", "3"],
    attribution: "&copy; Google",
    maxZoom: 20,
  },
  {
    id: "google-terrain",
    label: "گوگل — توپوگرافی",
    group: "google",
    url: "https://mt{s}.google.com/vt/lyrs=p&x={x}&y={y}&z={z}&hl=fa",
    subdomains: ["0", "1", "2", "3"],
    attribution: "&copy; Google",
    maxZoom: 20,
  },
  {
    id: "osm",
    label: "OpenStreetMap",
    group: "osm",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    subdomains: ["a", "b", "c"],
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
  {
    id: "carto-light",
    label: "روشن (Carto)",
    group: "carto",
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
    subdomains: ["a", "b", "c", "d"],
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    maxZoom: 20,
  },
  {
    id: "carto-dark",
    label: "تیره (Carto)",
    group: "carto",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
    subdomains: ["a", "b", "c", "d"],
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    maxZoom: 20,
  },
];

export const DEFAULT_STYLE_ID = "google-roadmap";
export const MAP_STYLE_STORAGE_KEY = "jaeiro_map_style";

export function getMapStyle(id: string | null | undefined): MapStyle {
  return MAP_STYLES.find((s) => s.id === id) ?? MAP_STYLES.find((s) => s.id === DEFAULT_STYLE_ID)!;
}

/** Tehran default view (used only when there are no markers to fit). */
export const DEFAULT_CENTER: [number, number] = [35.7219, 51.3347];
export const DEFAULT_ZOOM = 12;

/** External directions link — intentionally just a Google Maps URL, no routing API. */
export function directionsUrl(lat: number, lng: number): string {
  return `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
}
