"use client";
import * as React from "react";
import dynamic from "next/dynamic";
import { Spinner } from "@/components/ui/states";
import { cn } from "@/lib/cn";
import { MAP_STYLES, DEFAULT_STYLE_ID, MAP_STYLE_STORAGE_KEY } from "./provider";
import { pinInPolygon, type MapPin, type AreaPolygon } from "./types";

export type { MapPin } from "./types";

/**
 * Public map component (stable contract: `pins: MapPin[]`).
 * Adds: user-selectable base style (OpenStreetMap / Carto), drag-to-draw area filter,
 * and fullscreen mode. Renders React Leaflet; the actual map is client-only (ssr:false)
 * because Leaflet needs `window`. Tile styles are isolated in ./provider.ts.
 */
const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-canvas">
      <Spinner />
    </div>
  ),
});

const CtrlButton = ({
  active,
  onClick,
  children,
  title,
}: {
  active?: boolean;
  onClick: () => void;
  children: React.ReactNode;
  title: string;
}) => (
  <button
    type="button"
    onClick={onClick}
    title={title}
    aria-label={title}
    className={cn(
      "flex items-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-semibold shadow-card backdrop-blur transition",
      active ? "border-brand-500 bg-brand-500 text-white" : "border-ink-200 bg-white/95 text-ink-700 hover:bg-white",
    )}
  >
    {children}
  </button>
);

export function MapView({ pins, onAreaChange }: { pins: MapPin[]; onAreaChange?: (poly: AreaPolygon | null) => void }) {
  const [styleId, setStyleId] = React.useState(DEFAULT_STYLE_ID);
  const [styleMenu, setStyleMenu] = React.useState(false);
  const [drawMode, setDrawMode] = React.useState(false);
  const [fullscreen, setFullscreen] = React.useState(false);
  const [area, setArea] = React.useState<AreaPolygon | null>(null);

  // Restore the user's saved style.
  React.useEffect(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem(MAP_STYLE_STORAGE_KEY) : null;
    if (saved && MAP_STYLES.some((s) => s.id === saved)) setStyleId(saved);
  }, []);

  const chooseStyle = (id: string) => {
    setStyleId(id);
    setStyleMenu(false);
    try {
      window.localStorage.setItem(MAP_STYLE_STORAGE_KEY, id);
    } catch {
      /* ignore */
    }
  };

  // Notify the parent (list/count) whenever the drawn area changes.
  React.useEffect(() => {
    onAreaChange?.(area);
  }, [area, onAreaChange]);

  // Fullscreen: lock body scroll + allow Esc to exit.
  React.useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setFullscreen(false);
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen]);

  const handleAreaDrawn = React.useCallback((poly: AreaPolygon) => {
    setArea(poly);
    setDrawMode(false);
  }, []);

  // Markers reflect the drawn area (client-side spatial filter over our own pins).
  const markerPins = React.useMemo(() => (area ? pins.filter((p) => pinInPolygon(p, area)) : pins), [pins, area]);
  const activeStyleLabel = MAP_STYLES.find((s) => s.id === styleId)?.label ?? "استایل";

  return (
    <div
      className={cn(
        "relative w-full overflow-hidden border border-ink-200 shadow-card",
        fullscreen ? "fixed inset-0 z-[70] h-screen rounded-none" : "h-[68vh] rounded-3xl lg:h-full",
      )}
    >
      <LeafletMap
        pins={markerPins}
        styleId={styleId}
        drawMode={drawMode}
        area={area}
        fullscreen={fullscreen}
        onAreaDrawn={handleAreaDrawn}
      />

      {/* Controls overlay (top-right, away from Leaflet zoom at top-left) */}
      <div className="pointer-events-none absolute right-3 top-3 z-[1000] flex flex-col items-end gap-2">
        <div className="pointer-events-auto flex gap-2">
          <div className="relative">
            <CtrlButton title="استایل نقشه" active={styleMenu} onClick={() => setStyleMenu((v) => !v)}>
              🗺️ <span className="hidden sm:inline">{activeStyleLabel}</span>
            </CtrlButton>
            {styleMenu && (
              <div className="absolute end-0 mt-2 w-48 overflow-hidden rounded-xl border border-ink-200 bg-white py-1 shadow-pop">
                {MAP_STYLES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => chooseStyle(s.id)}
                    className={cn(
                      "block w-full px-3 py-2 text-right text-sm transition hover:bg-ink-50",
                      s.id === styleId ? "font-bold text-brand-600" : "text-ink-700",
                    )}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <CtrlButton
            title="انتخاب محدوده روی نقشه"
            active={drawMode}
            onClick={() => {
              setStyleMenu(false);
              setDrawMode((v) => !v);
            }}
          >
            ✏️ <span className="hidden sm:inline">{drawMode ? "در حال رسم…" : "انتخاب محدوده"}</span>
          </CtrlButton>

          <CtrlButton title={fullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"} active={fullscreen} onClick={() => setFullscreen((v) => !v)}>
            {fullscreen ? "✕" : "⛶"} <span className="hidden sm:inline">{fullscreen ? "بستن" : "تمام‌صفحه"}</span>
          </CtrlButton>
        </div>

        {area && (
          <button
            onClick={() => setArea(null)}
            className="pointer-events-auto rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-bold text-brand-700 shadow-card"
          >
            ✕ پاک کردن محدوده
          </button>
        )}
      </div>

      {/* Draw-mode hint */}
      {drawMode && (
        <div className="pointer-events-none absolute inset-x-0 top-3 z-[999] flex justify-center">
          <span className="rounded-full bg-ink-900/85 px-4 py-1.5 text-xs font-semibold text-white shadow-pop">
            دور محدوده‌ی موردنظرت روی نقشه خط بکش
          </span>
        </div>
      )}
    </div>
  );
}
