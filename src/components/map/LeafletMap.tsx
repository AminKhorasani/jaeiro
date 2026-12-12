"use client";
import "leaflet/dist/leaflet.css";
import * as React from "react";
import L from "leaflet";
import Link from "next/link";
import { MapContainer, TileLayer, Marker, Popup, Polygon, useMap } from "react-leaflet";
import { getMapStyle, DEFAULT_CENTER, DEFAULT_ZOOM, directionsUrl } from "./provider";
import type { MapPin, AreaPolygon } from "./types";
import { vendorTypeEmoji, vendorTypeLabels } from "@/lib/labels";
import { Icon } from "@/components/ui/Icon";
import { TYPE_COLOR, isPlaceholder, thumbFor, vendorCover } from "@/lib/art";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

export type LeafletMapProps = {
  pins: MapPin[];
  styleId: string;
  drawMode: boolean;
  area: AreaPolygon | null;
  fullscreen: boolean;
  onAreaDrawn: (poly: AreaPolygon) => void;
  /** Pin highlighted from outside (e.g. hovering its card in the list). */
  activeId?: string | null;
  onHoverPin?: (id: string | null) => void;
};

/** Marker HTML is a raw string — anything from the DB must be escaped (names are user-submitted). */
function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

/**
 * "Photo sticker" marker instead of a pin: a small tilted polaroid of the place itself,
 * framed in white, tinted by vendor type, with its rating and an exact-location dot.
 * Places without a photo get their type emoji on the type colour. Hover/active straightens
 * the sticker, lifts it and reveals the name.
 */
function markerIcon(pin: MapPin, index: number) {
  const color = TYPE_COLOR[pin.vendor_type] ?? TYPE_COLOR.restaurant;
  const photo = pin.image && !isPlaceholder(pin.image) ? thumbFor(pin.image) : null;
  const rating = Number(pin.avg_rating ?? 0);
  const tilt = index % 3 === 0 ? -6 : index % 3 === 1 ? 5 : -2;
  const inner = photo
    ? `<img src="${esc(photo)}" alt="" draggable="false" />`
    : `<span class="jm-emoji">${vendorTypeEmoji[pin.vendor_type] ?? "🍽️"}</span>`;

  return L.divIcon({
    className: "jm-marker-wrap",
    html: `<div class="jm-marker" style="--c:${color};--tilt:${tilt}deg;--d:${Math.min(index, 20) * 35}ms">
      <span class="jm-label">${esc(pin.name)}</span>
      <div class="jm-sticker">${inner}${
        rating > 0 ? `<span class="jm-rate">★ ${toFaDigits(rating.toFixed(1))}</span>` : ""
      }</div>
      <span class="jm-dot"></span>
    </div>`,
    iconSize: [56, 70],
    iconAnchor: [28, 66],
    popupAnchor: [0, -64],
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
    map.fitBounds(points, { padding: [70, 70], maxZoom: 16 });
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

/** Shrinks stickers when zoomed out so a dense area stays readable. */
function ZoomClass() {
  const map = useMap();
  React.useEffect(() => {
    const el = map.getContainer();
    const apply = () => el.classList.toggle("jm-far", map.getZoom() < 13);
    apply();
    map.on("zoomend", apply);
    return () => {
      map.off("zoomend", apply);
    };
  }, [map]);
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
      // Ignore presses on our own overlay controls.
      if ((e.target as HTMLElement).closest(".jm-ctrl")) return;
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
      line = L.polyline([latlng], { color: "#F2620E", weight: 3, opacity: 0.9, dashArray: "6 6" }).addTo(map);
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

/**
 * Zoom + "near me" controls, drawn in the brand's glass style instead of Leaflet's defaults.
 * "Near me" uses the browser's Geolocation API only — no geocoding/routing service.
 */
function MapControls() {
  const map = useMap();
  const ref = React.useRef<HTMLDivElement>(null);
  const [locating, setLocating] = React.useState(false);
  const [note, setNote] = React.useState<string | null>(null);
  const meRef = React.useRef<L.Marker | null>(null);

  React.useEffect(() => {
    if (ref.current) {
      L.DomEvent.disableClickPropagation(ref.current);
      L.DomEvent.disableScrollPropagation(ref.current);
    }
  }, []);

  React.useEffect(() => {
    const found = (e: L.LocationEvent) => {
      setLocating(false);
      meRef.current?.remove();
      meRef.current = L.marker(e.latlng, {
        interactive: false,
        icon: L.divIcon({ className: "jm-marker-wrap", html: '<span class="jm-me"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      }).addTo(map);
    };
    const failed = () => {
      setLocating(false);
      setNote("موقعیتت پیدا نشد. دسترسی لوکیشن مرورگر رو چک کن.");
      window.setTimeout(() => setNote(null), 3500);
    };
    map.on("locationfound", found);
    map.on("locationerror", failed);
    return () => {
      map.off("locationfound", found);
      map.off("locationerror", failed);
      meRef.current?.remove();
    };
  }, [map]);

  const btn =
    "flex size-10 items-center justify-center text-ink-700 transition hover:bg-white hover:text-brand-600 active:scale-95";

  return (
    <div ref={ref} className="jm-ctrl absolute bottom-4 left-4 z-[1000] flex flex-col items-start gap-2">
      {note && (
        <div className="max-w-[220px] rounded-xl bg-ink-900/85 px-3 py-2 text-xs font-medium leading-5 text-white shadow-pop">{note}</div>
      )}
      <button
        type="button"
        title="نزدیک من"
        aria-label="نزدیک من"
        onClick={() => {
          setLocating(true);
          map.locate({ setView: true, maxZoom: 15 });
        }}
        className={cn("jm-glass rounded-2xl", btn, locating && "text-brand-600")}
      >
        <Icon name="locate" className={cn("size-[19px]", locating && "animate-spin")} />
      </button>
      <div className="jm-glass flex flex-col overflow-hidden rounded-2xl">
        <button type="button" title="بزرگ‌نمایی" aria-label="بزرگ‌نمایی" onClick={() => map.zoomIn()} className={btn}>
          <Icon name="plus" className="size-[19px]" />
        </button>
        <span className="mx-2.5 h-px bg-ink-200/80" />
        <button type="button" title="کوچک‌نمایی" aria-label="کوچک‌نمایی" onClick={() => map.zoomOut()} className={btn}>
          <Icon name="minus" className="size-[19px]" />
        </button>
      </div>
    </div>
  );
}

export function VendorPopupCard({ pin, position }: { pin: MapPin; position: [number, number] }) {
  const cover = vendorCover(pin);
  const rating = Number(pin.avg_rating ?? 0);
  const color = TYPE_COLOR[pin.vendor_type] ?? TYPE_COLOR.restaurant;
  return (
    <div className="w-64 overflow-hidden" dir="rtl">
      <div className={cn("relative aspect-[16/10] w-full overflow-hidden", cover.tint)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover.src} alt={cover.illustrated ? "" : pin.name} className="size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />
        <span
          className="absolute end-2.5 top-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm"
          style={{ background: color }}
        >
          {vendorTypeLabels[pin.vendor_type] ?? pin.vendor_type}
        </span>
        {rating > 0 && (
          <span className="absolute bottom-2.5 start-2.5 inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-xs font-extrabold text-ink-900">
            <Icon name="star" className="size-3.5 fill-warning text-warning" strokeWidth={1.4} />
            <span className="tnum">{toFaDigits(rating.toFixed(1))}</span>
            {(pin.reviews_count ?? 0) > 0 && (
              <span className="font-medium text-ink-400">({toFaDigits(pin.reviews_count ?? 0)})</span>
            )}
          </span>
        )}
      </div>
      <div className="p-3.5">
        <h4 className="truncate text-[15px] font-extrabold text-ink-900">{pin.name}</h4>
        {pin.neighborhood && (
          <div className="mt-0.5 flex items-center gap-1 text-xs text-ink-500">
            <Icon name="pin" className="size-3.5 text-ink-400" />
            {pin.neighborhood}
          </div>
        )}
        <div className="mt-3 flex gap-2">
          <Link
            href={`/vendors/${pin.slug}`}
            className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-brand-500 py-2 text-xs font-bold !text-white transition hover:bg-brand-600"
          >
            دیدن تجربه‌ها
            <Icon name="arrow-start" className="size-3.5" strokeWidth={2.2} />
          </Link>
          <a
            href={directionsUrl(position[0], position[1])}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1 rounded-xl border border-ink-200 px-3 py-2 text-xs font-bold !text-ink-700 transition hover:border-brand-300 hover:!text-brand-700"
          >
            <Icon name="compass" className="size-3.5" />
            مسیر
          </a>
        </div>
      </div>
    </div>
  );
}

export default function LeafletMap({
  pins,
  styleId,
  drawMode,
  area,
  fullscreen,
  onAreaDrawn,
  activeId,
  onHoverPin,
}: LeafletMapProps) {
  const style = getMapStyle(styleId);
  const placed = React.useMemo(
    () =>
      pins
        .map((p) => ({ pin: p, pos: toLatLng(p) }))
        .filter((x): x is { pin: MapPin; pos: [number, number] } => x.pos !== null),
    [pins],
  );
  const points = React.useMemo(() => placed.map((x) => x.pos), [placed]);
  // Icons are built once per result set. Highlighting toggles a class on the existing
  // element instead of swapping icons, so markers are not re-created (and their entry
  // animation does not replay) every time a card in the list is hovered.
  const icons = React.useMemo(() => placed.map(({ pin }, i) => markerIcon(pin, i)), [placed]);
  const markerRefs = React.useRef(new Map<string, L.Marker>());

  React.useEffect(() => {
    markerRefs.current.forEach((marker, id) => {
      const on = id === activeId;
      marker.getElement()?.querySelector(".jm-marker")?.classList.toggle("is-active", on);
      marker.setZIndexOffset(on ? 1000 : 0);
    });
  }, [activeId, icons]);

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={DEFAULT_ZOOM}
      scrollWheelZoom
      zoomControl={false}
      className="size-full"
      style={{ background: "#F7EBDD" }}
    >
      <TileLayer
        key={style.id}
        url={style.url}
        attribution={style.attribution}
        subdomains={style.subdomains ?? "abc"}
        maxZoom={style.maxZoom}
        className={style.className}
      />
      <FitBounds points={points} active={!drawMode && !area} />
      <Resizer dep={`${fullscreen}-${style.id}`} />
      <ZoomClass />
      <LassoController drawMode={drawMode} onAreaDrawn={onAreaDrawn} />
      <MapControls />
      {area && area.length >= 3 && (
        <Polygon
          positions={area}
          pathOptions={{ color: "#F2620E", weight: 2.5, dashArray: "6 6", fillColor: "#F2620E", fillOpacity: 0.08 }}
        />
      )}
      {placed.map(({ pin, pos }, i) => (
        <Marker
          key={pin.id}
          position={pos}
          icon={icons[i]}
          riseOnHover
          ref={(m) => {
            if (m) markerRefs.current.set(pin.id, m);
            else markerRefs.current.delete(pin.id);
          }}
          eventHandlers={
            onHoverPin
              ? { mouseover: () => onHoverPin(pin.id), mouseout: () => onHoverPin(null) }
              : undefined
          }
        >
          <Popup className="jm-popup" closeButton={false} minWidth={256} maxWidth={256}>
            <VendorPopupCard pin={pin} position={pos} />
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
