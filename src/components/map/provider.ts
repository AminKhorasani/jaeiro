/**
 * Map tile providers / styles — ISOLATED ON PURPOSE.
 *
 * MVP policy (approved):
 *  - Free, keyless raster tiles only. No Google Maps, no paid map API.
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
 * MapView/LeafletMap only consume this module's exports.
 */
export type MapStyle = {
  id: string;
  label: string; // Persian label shown in the switcher
  group: "osm" | "carto";
  url: string;
  attribution: string;
  maxZoom: number;
  subdomains?: string[];
};

export const MAP_STYLES: MapStyle[] = [
  {
    id: "osm",
    label: "استاندارد",
    group: "osm",
    url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
    subdomains: ["a", "b", "c"],
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    maxZoom: 19,
  },
  {
    id: "carto-light",
    label: "روشن",
    group: "carto",
    url: "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}.png",
    subdomains: ["a", "b", "c", "d"],
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    maxZoom: 20,
  },
  {
    id: "carto-voyager",
    label: "رنگی",
    group: "carto",
    url: "https://{s}.basemaps.cartocdn.com/rastertiles/voyager/{z}/{x}/{y}.png",
    subdomains: ["a", "b", "c", "d"],
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    maxZoom: 20,
  },
  {
    id: "carto-dark",
    label: "تیره",
    group: "carto",
    url: "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}.png",
    subdomains: ["a", "b", "c", "d"],
    attribution: "&copy; OpenStreetMap &copy; CARTO",
    maxZoom: 20,
  },
];

export const DEFAULT_STYLE_ID = "osm";
export const MAP_STYLE_STORAGE_KEY = "jaeiro_map_style";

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
