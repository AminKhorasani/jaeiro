"use client";
import "leaflet/dist/leaflet.css";
import * as React from "react";
import L from "leaflet";
import { MapContainer, TileLayer, Marker, Polygon, useMap, useMapEvents } from "react-leaflet";
import { getMapStyle, DEFAULT_CENTER } from "@/components/map/provider";
import type { AreaPolygon } from "@/components/map/types";
import type { HeroVendor } from "@/lib/occasions";

/**
 * The home hero's live Tehran map (cream by day, the night map in the dark theme) — the only map in the product.
 *
 * Every place is one marker holding two states: an ember dot and the brand's pizza slice
 * (the cut-out of the «ج» logo). Category selection never rebuilds markers; it toggles
 * classes, so places *light up* and *go dark* with a transition:
 *   • nothing selected → every place a softly breathing ember
 *   • a category       → matches light up as glowing slices, the rest go dark
 *   • a selected place → its slice lifts, pulses and shows its name
 * Overlay UI (dock, controls, place card) lives in MapHero, above the map, and drives the
 * map through the instance passed to `onMap`.
 */

const SLICE = "M619 584.2 L619 782 A14 14 0 0 1 595.1 791.9 L469.5 666.3 A192 192 0 0 1 619 584.2 Z";

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function pinIcon(v: HeroVendor, i: number) {
  return L.divIcon({
    className: "jm-marker-wrap",
    html: `<div class="jh-pin" style="--d:${(i % 12) * 200}ms;--i:${Math.min(i, 16) * 45}ms">
      <span class="jh-dot"></span>
      <span class="jh-lit">
        <span class="jh-glow"></span>
        <svg class="jh-slice" viewBox="452 566 186 240" aria-hidden="true"><path d="${SLICE}" /><circle class="jh-topping" cx="586" cy="655" r="17" /><circle class="jh-topping" cx="597" cy="737" r="13" /></svg>
      </span>
      <span class="jm-label">${esc(v.name)}</span>
    </div>`,
    iconSize: [34, 44],
    iconAnchor: [17, 38],
  });
}

/** Hand the Leaflet instance to the overlay UI. */
function Bridge({ onMap }: { onMap: (map: L.Map) => void }) {
  const map = useMap();
  React.useEffect(() => onMap(map), [map, onMap]);
  return null;
}

/** Keep tiles covering the box through window resizes and the fullscreen motion. */
function AutoResize() {
  const map = useMap();
  React.useEffect(() => {
    const ro = new ResizeObserver(() => map.invalidateSize({ pan: false }));
    ro.observe(map.getContainer());
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/** Clicking empty map closes the place card. */
function BackgroundClick({ onClear }: { onClear: () => void }) {
  useMapEvents({ click: () => onClear() });
  return null;
}

/** Re-frame on the lit places (or all places), keeping the dock area clear. */
function Framer({ points, bottom, frameKey }: { points: [number, number][]; bottom: number; frameKey: string }) {
  const map = useMap();
  React.useEffect(() => {
    if (!points.length) return;
    const t = window.setTimeout(() => {
      map.invalidateSize({ pan: false });
      if (points.length === 1) map.flyTo(points[0], 15, { duration: 1 });
      else map.flyToBounds(points, { paddingTopLeft: [70, 90], paddingBottomRight: [70, bottom], maxZoom: 15, duration: 1 });
    }, 60);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [frameKey, bottom, map]);
  return null;
}

/**
 * Freehand lasso (pointer events → mouse, touch, pen). Panning is suspended while drawing;
 * on release (≥3 points) the polygon is reported and used as an area filter in place.
 */
function Lasso({ active, onDrawn }: { active: boolean; onDrawn: (poly: AreaPolygon) => void }) {
  const map = useMap();
  React.useEffect(() => {
    if (!active) return;
    const el = map.getContainer();
    const wasDragging = map.dragging.enabled();
    map.dragging.disable();
    map.doubleClickZoom.disable();
    el.classList.add("jaeiro-drawing");
    el.style.touchAction = "none";

    let drawing = false;
    let pts: [number, number][] = [];
    let last: L.Point | null = null;
    let line: L.Polyline | null = null;
    const at = (x: number, y: number) => {
      const r = el.getBoundingClientRect();
      const cp = L.point(x - r.left, y - r.top);
      return { ll: map.containerPointToLatLng(cp), cp };
    };
    const down = (e: PointerEvent) => {
      if (e.button != null && e.button !== 0) return;
      e.preventDefault();
      drawing = true;
      const { ll, cp } = at(e.clientX, e.clientY);
      pts = [[ll.lat, ll.lng]];
      last = cp;
      line?.remove();
      line = L.polyline([ll], { color: "#FF9E67", weight: 3, opacity: 0.95, dashArray: "6 6", className: "jh-lasso" }).addTo(map);
      try {
        el.setPointerCapture(e.pointerId);
      } catch {
        /* ignore */
      }
    };
    const move = (e: PointerEvent) => {
      if (!drawing) return;
      e.preventDefault();
      const { ll, cp } = at(e.clientX, e.clientY);
      if (last && cp.distanceTo(last) < 6) return;
      last = cp;
      pts.push([ll.lat, ll.lng]);
      line?.addLatLng(ll);
    };
    const up = (e: PointerEvent) => {
      if (!drawing) return;
      drawing = false;
      e.preventDefault();
      line?.remove();
      line = null;
      if (pts.length >= 3) onDrawn(pts);
    };
    el.addEventListener("pointerdown", down);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerup", up);
    el.addEventListener("pointercancel", up);
    return () => {
      el.removeEventListener("pointerdown", down);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerup", up);
      el.removeEventListener("pointercancel", up);
      line?.remove();
      if (wasDragging) map.dragging.enable();
      map.doubleClickZoom.enable();
      el.classList.remove("jaeiro-drawing");
      el.style.touchAction = "";
    };
  }, [active, map, onDrawn]);
  return null;
}

export default function HeroMap({
  vendors,
  litIds,
  selectedId,
  onSelect,
  drawMode,
  area,
  onAreaDrawn,
  fullscreen,
  dockSpace,
  frameKey,
  onMap,
  revealed,
}: {
  vendors: HeroVendor[];
  /** null = no filter: every place is a soft ember. */
  litIds: string[] | null;
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  drawMode: boolean;
  area: AreaPolygon | null;
  onAreaDrawn: (poly: AreaPolygon) => void;
  fullscreen: boolean;
  /** Pixels at the bottom covered by the dock + search, kept clear when framing. */
  dockSpace: number;
  /** Changes whenever the map should re-frame (filter / area change). */
  frameKey: string;
  onMap: (map: L.Map) => void;
  /** False while the intro loader covers the map: pins wait, then play their entry. */
  revealed: boolean;
}) {
  const style = getMapStyle("night");
  const litSet = React.useMemo(() => new Set(litIds ?? []), [litIds]);
  const touch = typeof window !== "undefined" && L.Browser.mobile;

  // Built once per vendor list — lighting is a class toggle, not a new icon.
  const icons = React.useMemo(() => vendors.map((v, i) => pinIcon(v, i)), [vendors]);
  const refs = React.useRef(new Map<string, L.Marker>());
  // Markers mount one render after this component (MapContainer renders its children only
  // once the Leaflet instance exists), so lighting must re-run when the map becomes ready.
  const [ready, setReady] = React.useState(false);

  React.useEffect(() => {
    const filtering = litIds !== null;
    refs.current.forEach((marker, id) => {
      const el = marker.getElement()?.querySelector(".jh-pin");
      if (!el) return;
      const lit = litSet.has(id);
      el.classList.toggle("is-lit", lit);
      el.classList.toggle("is-dim", filtering && !lit);
      el.classList.toggle("is-selected", id === selectedId);
      marker.setZIndexOffset(id === selectedId ? 2000 : lit ? 500 : 0);
    });
  }, [litSet, litIds, selectedId, icons, ready]);

  // Interaction follows the mode: on phones the embedded map must not trap page scroll.
  const map = React.useRef<L.Map | null>(null);
  const handleMap = React.useCallback(
    (m: L.Map) => {
      map.current = m;
      onMap(m);
      setReady(true);
    },
    [onMap],
  );
  React.useEffect(() => {
    const m = map.current;
    if (!m) return;
    if (fullscreen) {
      m.scrollWheelZoom.enable();
      m.dragging.enable();
    } else {
      m.scrollWheelZoom.disable();
      if (touch) m.dragging.disable();
      else m.dragging.enable();
    }
  }, [fullscreen, touch]);

  React.useEffect(() => {
    map.current?.getContainer().classList.toggle("jh-revealed", revealed);
  }, [revealed, ready]);

  const framePoints = React.useMemo(() => {
    const list = litIds !== null && litSet.size ? vendors.filter((v) => litSet.has(v.id)) : vendors;
    return list.map((v) => [v.latitude, v.longitude] as [number, number]);
  }, [vendors, litSet, litIds]);

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={12}
      zoomControl={false}
      scrollWheelZoom={false}
      dragging={!touch}
      className="size-full"
      style={{ background: "rgb(var(--hero))" }}
    >
      <TileLayer url={style.url} attribution={style.attribution} subdomains={style.subdomains ?? "abc"} maxZoom={style.maxZoom} className="jh-tiles" />
      <Bridge onMap={handleMap} />
      <AutoResize />
      <BackgroundClick onClear={() => onSelect(null)} />
      <Framer points={framePoints} bottom={dockSpace} frameKey={`${frameKey}|${fullscreen}`} />
      <Lasso active={drawMode} onDrawn={onAreaDrawn} />
      {area && area.length >= 3 && (
        <Polygon
          positions={area}
          pathOptions={{ color: "#FF9E67", weight: 2, dashArray: "6 6", fillColor: "#F2620E", fillOpacity: 0.1, className: "jh-lasso" }}
        />
      )}
      {vendors.map((v, i) => (
        <Marker
          key={v.id}
          position={[v.latitude, v.longitude]}
          icon={icons[i]}
          riseOnHover
          eventHandlers={{
            click: (e) => {
              L.DomEvent.stopPropagation(e.originalEvent);
              onSelect(v.id);
            },
          }}
          ref={(m) => {
            if (m) refs.current.set(v.id, m);
            else refs.current.delete(v.id);
          }}
        />
      ))}
    </MapContainer>
  );
}
