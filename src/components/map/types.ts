/** A vendor marker for the map. Data comes only from our own DB (see server/queries.getMapVendors). */
export type MapPin = {
  id: string;
  slug: string;
  name: string;
  vendor_type: string;
  neighborhood?: string | null;
  latitude?: number | string | null;
  longitude?: number | string | null;
  avg_rating?: number | string | null;
  reviews_count?: number | null;
  image?: string | null;
};

/**
 * A free-drawn area (Divar-style lasso): an ordered list of [lat, lng] vertices
 * forming a closed polygon. Pure client-side spatial filter over our own pins.
 */
export type AreaPolygon = [number, number][];

/** Ray-casting point-in-polygon test. `poly` vertices are [lat, lng]. */
export function pointInPolygon(lat: number, lng: number, poly: AreaPolygon): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [yi, xi] = poly[i];
    const [yj, xj] = poly[j];
    const intersect = yi > lat !== yj > lat && lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

/** True if a pin has coordinates and falls inside the drawn polygon. */
export function pinInPolygon(pin: MapPin, poly: AreaPolygon): boolean {
  if (poly.length < 3 || pin.latitude == null || pin.longitude == null) return false;
  const lat = Number(pin.latitude);
  const lng = Number(pin.longitude);
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
  return pointInPolygon(lat, lng, poly);
}
