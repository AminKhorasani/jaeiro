"use client";
import "leaflet/dist/leaflet.css";
import * as React from "react";
import L from "leaflet";
import Link from "next/link";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import { getMapStyle, DEFAULT_CENTER } from "@/components/map/provider";
import { VendorPopupCard } from "@/components/map/LeafletMap";
import { Icon } from "@/components/ui/Icon";
import type { HeroVendor } from "@/lib/occasions";

/**
 * The home hero's live "Tehran at night" map. Every place is a softly glowing dot; the
 * places matching the current mood/wish become the brand's own pizza slice — the cut-out
 * from the «ج» logo — glowing orange. Data is our own vendors only, on keyless OSM tiles.
 */

/** The slice cut-out from the logo glyph (components/brand/Logo.tsx), same artboard. */
const SLICE = "M619 584.2 L619 782 A14 14 0 0 1 595.1 791.9 L469.5 666.3 A192 192 0 0 1 619 584.2 Z";

function esc(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
}

function dotIcon(v: HeroVendor, i: number, dim: boolean) {
  return L.divIcon({
    className: "jm-marker-wrap",
    html: `<span class="jh-dot${dim ? " is-dim" : ""}" style="--d:${(i % 12) * 220}ms"></span><span class="jm-label jh-dot-label">${esc(v.name)}</span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -10],
  });
}

function sliceIcon(v: HeroVendor, i: number) {
  return L.divIcon({
    className: "jm-marker-wrap",
    html: `<div class="jh-hit" style="--d:${Math.min(i, 14) * 60}ms">
      <span class="jh-glow"></span>
      <svg class="jh-slice" viewBox="452 566 186 240" aria-hidden="true"><path d="${SLICE}" /><circle class="jh-topping" cx="586" cy="655" r="17" /><circle class="jh-topping" cx="597" cy="737" r="13" /></svg>
      <span class="jm-label">${esc(v.name)}</span>
    </div>`,
    iconSize: [34, 44],
    iconAnchor: [29, 42],
    popupAnchor: [0, -40],
  });
}

/** Re-frame the map on the current matches (or on all places when nothing is selected). */
function Framer({ points, dockSpace }: { points: [number, number][]; dockSpace: number }) {
  const map = useMap();
  const key = points.map((p) => p.join(",")).join("|");
  React.useEffect(() => {
    if (!points.length) return;
    // The map mounts inside a client-only chunk, often before its box has its final width:
    // re-measure first, otherwise tiles stop short and the framing is computed for the wrong size.
    const t = window.setTimeout(() => {
      map.invalidateSize();
      const opts = { paddingTopLeft: [70, 80] as L.PointTuple, paddingBottomRight: [70, dockSpace] as L.PointTuple, maxZoom: 15, duration: 1.1 };
      if (points.length === 1) map.flyTo(points[0], 15, { duration: 1.1 });
      else map.flyToBounds(points, opts);
    }, 60);
    return () => window.clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, map, dockSpace]);
  return null;
}

/** Keep tiles covering the box when the window (and so the full-bleed hero) resizes. */
function AutoResize() {
  const map = useMap();
  React.useEffect(() => {
    const el = map.getContainer();
    const ro = new ResizeObserver(() => map.invalidateSize());
    ro.observe(el);
    return () => ro.disconnect();
  }, [map]);
  return null;
}

/** Side controls: open the full map, "near me" (browser Geolocation only), lasso → /map, zoom. */
function HeroControls() {
  const map = useMap();
  const ref = React.useRef<HTMLDivElement>(null);
  const meRef = React.useRef<L.Marker | null>(null);
  const [locating, setLocating] = React.useState(false);

  React.useEffect(() => {
    if (ref.current) {
      L.DomEvent.disableClickPropagation(ref.current);
      L.DomEvent.disableScrollPropagation(ref.current);
    }
    const found = (e: L.LocationEvent) => {
      setLocating(false);
      meRef.current?.remove();
      meRef.current = L.marker(e.latlng, {
        interactive: false,
        icon: L.divIcon({ className: "jm-marker-wrap", html: '<span class="jm-me"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      }).addTo(map);
    };
    const failed = () => setLocating(false);
    map.on("locationfound", found);
    map.on("locationerror", failed);
    return () => {
      map.off("locationfound", found);
      map.off("locationerror", failed);
      meRef.current?.remove();
    };
  }, [map]);

  const round =
    "flex size-10 items-center justify-center rounded-full border border-white/15 bg-[#1f140c]/70 text-white/90 backdrop-blur-md transition hover:border-brand-400/60 hover:text-white";

  return (
    <div ref={ref} className="absolute right-4 top-1/2 z-[1000] hidden -translate-y-1/2 flex-col items-start gap-2.5 sm:flex">
      <Link href="/map" title="نقشه‌ی کامل" aria-label="نقشه‌ی کامل" className={`${round} !text-white/90`}>
        <Icon name="expand" className="size-[18px]" />
      </Link>
      <button
        type="button"
        title="نزدیک من"
        aria-label="نزدیک من"
        onClick={() => {
          setLocating(true);
          map.locate({ setView: true, maxZoom: 15 });
        }}
        className={round}
      >
        <Icon name="locate" className={locating ? "size-[18px] animate-spin text-brand-300" : "size-[18px]"} />
      </button>
      <Link
        href="/map"
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-500 px-4 text-sm font-bold !text-white shadow-[0_8px_24px_rgba(242,98,14,.45)] transition hover:bg-brand-600"
      >
        <Icon name="lasso" className="size-[18px]" />
        انتخاب روی نقشه
      </Link>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-white/15 bg-[#1f140c]/70 text-white/90 backdrop-blur-md">
        <button type="button" aria-label="بزرگ‌نمایی" onClick={() => map.zoomIn()} className="flex size-10 items-center justify-center hover:text-white">
          <Icon name="plus" className="size-[18px]" />
        </button>
        <span className="mx-2 h-px bg-white/15" />
        <button type="button" aria-label="کوچک‌نمایی" onClick={() => map.zoomOut()} className="flex size-10 items-center justify-center hover:text-white">
          <Icon name="minus" className="size-[18px]" />
        </button>
      </div>
    </div>
  );
}

export default function HeroMap({
  vendors,
  matchIds,
  dockSpace,
}: {
  vendors: HeroVendor[];
  /** null = nothing selected (all places shown as dots, framed together). */
  matchIds: string[] | null;
  /** Pixels at the bottom covered by the dock + search, kept clear when framing. */
  dockSpace: number;
}) {
  const style = getMapStyle("night");
  const matchSet = React.useMemo(() => new Set(matchIds ?? []), [matchIds]);
  const filtering = matchIds !== null;
  const touch = typeof window !== "undefined" && L.Browser.mobile;

  const framed = React.useMemo(() => {
    const list = filtering && matchSet.size ? vendors.filter((v) => matchSet.has(v.id)) : vendors;
    return list.map((v) => [v.latitude, v.longitude] as [number, number]);
  }, [vendors, matchSet, filtering]);

  // Icons depend on the match set; rebuilding them replays the entry animation on purpose.
  const icons = React.useMemo(
    () =>
      vendors.map((v, i) =>
        matchSet.has(v.id) ? sliceIcon(v, i) : dotIcon(v, i, filtering && matchSet.size > 0),
      ),
    [vendors, matchSet, filtering],
  );

  return (
    <MapContainer
      center={DEFAULT_CENTER}
      zoom={12}
      zoomControl={false}
      scrollWheelZoom={false}
      dragging={!touch}
      attributionControl
      className="size-full"
      style={{ background: "#16100b" }}
    >
      <TileLayer
        url={style.url}
        attribution={style.attribution}
        subdomains={style.subdomains ?? "abc"}
        maxZoom={style.maxZoom}
        className="jm-tiles-night"
      />
      <AutoResize />
      <Framer points={framed} dockSpace={dockSpace} />
      <HeroControls />
      {vendors.map((v, i) => (
        <Marker
          key={`${v.id}-${matchSet.has(v.id) ? "hit" : "dot"}`}
          position={[v.latitude, v.longitude]}
          icon={icons[i]}
          zIndexOffset={matchSet.has(v.id) ? 500 : 0}
          riseOnHover
        >
          <Popup className="jm-popup" closeButton={false} minWidth={256} maxWidth={256}>
            <VendorPopupCard pin={v} position={[v.latitude, v.longitude]} />
          </Popup>
        </Marker>
      ))}
    </MapContainer>
  );
}
