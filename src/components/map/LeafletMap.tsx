"use client";
import "leaflet/dist/leaflet.css";
import * as React from "react";
import L from "leaflet";
import Link from "next/link";
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMap } from "react-leaflet";
import { getMapStyle, DEFAULT_CENTER, DEFAULT_ZOOM, directionsUrl } from "./provider";
import type { MapPin, AreaPolygon } from "./types";
import { vendorTypeEmoji, vendorTypeLabels } from "@/lib/labels";
import { RatingStars } from "@/components/ui/Rating";

export type LeafletMapProps = {
  pins: MapPin[];
  styleId: string;
  drawMode: boolean;
  area: AreaPolygon | null;
  fullscreen: boolean;
  onAreaDrawn: (poly: AreaPolygon) => void;
};

/** Brand teardrop pin with the vendor-type emoji (divIcon → no external marker image assets). */
function vendorIcon(type: string) {
  const emoji = vendorTypeEmoji[type] ?? "📍";
  return L.divIcon({
    className: "jaeiro-pin",
    html: `<div style="display:flex;align-items:center;justify-content:center;width:34px;height:34px;border-radius:50% 50% 50% 0;transform:rotate(-45deg);background:#F2620E;border:2px solid #fff;box-shadow:0 2px 6px rgba(95,60,20,.35)">
             <span style="transform:rotate(45deg);font-size:17px;line-height:1">${emoji}</span>
           </div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 34],
    popupAnchor: [0, -32],
  });
}

function toLatLng(p: MapPin): [number, number] | null {
  if (p.latitude == null || p.longitude == null) return null;
  const lat = Number(p.latitude);
  const lng = Number(p.longitude);
  return Number.isFinite(lat) && Number.isFinite(lng) ? [lat, lng] : null;
}

/** Fit the view to the current markers whenever they change (DB filters / area refilter). */
function FitBounds({ points, active }: { points: [number, number][]; active: boolean }) {
  const map = useMap();
  React.useEffect(() => {
    if (!active || points.length === 0) return;
    if (points.length === 1) {
      map.setView(points[0], 15);
      return;
    }
    map.fitBounds(points, { padding: [40, 40], maxZoom: 16 });
  }, [points, map, active]);
  return null;
}

/** Re-measure the map after a layout/size change (fullscreen toggle, style switch). */
function Resizer({ dep }: { dep: string }) {
  const map = useMap();
  React.useEffect(() => {
    const t = setTimeout(() => map.invalidateSize(), 220);
    return () => clearTimeout(t);
  }, [dep, map]);
  return null;
}

/**
 * Divar-style freehand lasso: drag (mouse or touch) to draw a closed polygon.
 * Uses pointer events on the map container so mouse + touch + pen all work.
 * Map panning is disabled while drawing; markers are made non-interactive so the
 * drag isn't hijacked. On release (≥3 points) the polygon vertices are reported.
 */
function LassoController({ drawMode, onAreaDrawn }: { drawMode: boolean; onAreaDrawn: (poly: AreaPolygon) => void }) {
  const map = useMap();
  React.useEffect(() => {
    if (!drawMode) return;
    const container = map.getContainer();

    map.dragging.disable();
    map.doubleClickZoom.disable();
    container.classList.add("jaeiro-drawing");
    container.style.cursor = "crosshair";
    container.style.touchAction = "none";

    let drawing = false;
    let pts: [number, number][] = [];
    let last: L.Point | null = null;
    let line: L.Polyline | null = null;

    const toLatLngPt = (clientX: number, clientY: number) => {
      const rect = container.getBoundingClientRect();
      const cp = L.point(clientX - rect.left, clientY - rect.top);
      return { latlng: map.containerPointToLatLng(cp), cp };
    };

    const onDown = (e: PointerEvent) => {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      drawing = true;
      pts = [];
      last = null;
      if (line) {
        map.removeLayer(line);
        line = null;
      }
      const { latlng, cp } = toLatLngPt(e.clientX, e.clientY);
      pts.push([latlng.lat, latlng.lng]);
      last = cp;
      line = L.polyline([latlng], { color: "#F2620E", weight: 3, opacity: 0.9 }).addTo(map);
      try {
        container.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };

    const onMove = (e: PointerEvent) => {
      if (!drawing) return;
      e.preventDefault();
      const { latlng, cp } = toLatLngPt(e.clientX, e.clientY);
      // throttle: only add a point after moving ~6px (keeps the polygon light)
      if (last && cp.distanceTo(last) < 6) return;
      last = cp;
      pts.push([latlng.lat, latlng.lng]);
      line?.addLatLng(latlng);
    };

    const onUp = (e: PointerEvent) => {
      if (!drawing) return;
      drawing = false;
      e.preventDefault();
      if (line) {
        map.removeLayer(line);
        line = null;
      }
      if (pts.length >= 3) onAreaDrawn(pts);
    };

    container.addEventListener("pointerdown", onDown);
    container.addEventListener("pointermove", onMove);
    container.addEventListener("pointerup", onUp);
    container.addEventListener("pointercancel", onUp);

    return () => {
      container.removeEventListener("pointerdown", onDown);
      container.removeEventListener("pointermove", onMove);
      container.removeEventListener("pointerup", onUp);
      container.removeEventListener("pointercancel", onUp);
      if (line) map.removeLayer(line);
      map.dragging.enable();
      map.doubleClickZoom.enable();
      container.classList.remove("jaeiro-drawing");
      container.style.cursor = "";
      container.style.touchAction = "";
    };
  }, [drawMode, map, onAreaDrawn]);
  return null;
}

function VendorPopupCard({ pin, position }: { pin: MapPin; position: [number, number] }) {
  return (
    <div className="w-56">
      <div className="mb-2 h-24 w-full overflow-hidden rounded-xl bg-ink-100">
        {pin.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={pin.image} alt={pin.name} className="size-full object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-3xl">
            {vendorTypeEmoji[pin.vendor_type] ?? "🍽️"}
          </div>
        )}
      </div>
      <h4 className="truncate text-sm font-bold text-ink-900">{pin.name}</h4>
      <div className="mt-0.5 text-xs text-ink-500">
        {vendorTypeLabels[pin.vendor_type] ?? pin.vendor_type}
        {pin.neighborhood ? ` · ${pin.neighborhood}` : ""}
      </div>
      <div className="mt-1">
        <RatingStars value={Number(pin.avg_rating ?? 0)} count={pin.reviews_count ?? 0} size="sm" />
      </div>
      <div className="mt-2.5 flex gap-2">
        <Link
          href={`/vendors/${pin.slug}`}
          className="flex-1 rounded-lg bg-brand-500 py-1.5 text-center text-xs font-semibold text-white hover:bg-brand-600"
        >
          صفحه‌ی کامل
        </Link>
        <a
          href={directionsUrl(position[0], position[1])}
          target="_blank"
          rel="noreferrer"
          className="rounded-lg border border-ink-200 px-2.5 py-1.5 text-xs font-semibold text-ink-700 hover:bg-ink-50"
        >
          مسیر
        </a>
      </div>
    </div>
  );
}

export default function LeafletMap({ pins, styleId, drawMode, area, fullscreen, onAreaDrawn }: LeafletMapProps) {
  const style = getMapStyle(styleId);
  const placed = React.useMemo(
    () =>
      pins
        .map((p) => ({ pin: p, pos: toLatLng(p) }))
        .filter((x): x is { pin: MapPin; pos: [number, number] } => x.pos !== null),
    [pins],
  );
  const points = React.useMemo(() => placed.map((x) => x.pos), [placed]);

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      scrollWheelZoom
      className="size-full"
      style={{ background: "#FFF5EC" }}
    >
      <TileLayer
        key={style.id}
        url={style.url}
        attribution={style.attribution}
        subdomains={style.subdomains ?? "abc"}
        maxZoom={style.maxZoom}
      />
      <FitBounds points={points} active={!drawMode && !area} />
      <Resizer dep={`${fullscreen}-${style.id}`} />
      <LassoController drawMode={drawMode} onAreaDrawn={onAreaDrawn} />
      {area && area.length >= 3 && (
        <Polygon positions={area} pathOptions={{ color: "#F2620E", weight: 2.5, fillColor: "#F2620E", fillOpacity: 0.1 }} />
      )}
      {placed.map(({ pin, pos }) => (
        <Marker key={pin.id} position={pos} icon={vendorIcon(pin.vendor_type)}>
          <Popup>
            <VendorPopupCard pin={pin} position={pos} />
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
