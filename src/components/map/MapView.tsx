"use client";
import * as React from "react";
import dynamic from "next/dynamic";
import { BrandLoading } from "@/components/ui/states";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { TYPE_COLOR } from "@/lib/art";
import { vendorTypeLabels } from "@/lib/labels";
import { MAP_STYLES, DEFAULT_STYLE_ID, MAP_STYLE_STORAGE_KEY } from "./provider";
import { pinInPolygon, type MapPin, type AreaPolygon } from "./types";

export type { MapPin } from "./types";

/**
 * Public map component (stable contract: `pins: MapPin[]`).
 * Adds: user-selectable base style (warm brand tint / standard / soft / night — all keyless OSM), drag-to-draw
 * area filter, fullscreen mode, a type legend, and two-way highlighting with a result list
 * (`activeId` / `onHoverPin`). The actual map is client-only (ssr:false) because Leaflet
 * needs `window`. Tile styles are isolated in ./provider.ts.
 */
const LeafletMap = dynamic(() => import("./LeafletMap"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-[#F7EBDD]">
      <BrandLoading label="نقشه داره باز می‌شه…" />
    </div>
  ),
});

function CtrlButton({
  active,
  onClick,
  icon,
  label,
  title,
}: {
  active?: boolean;
  onClick: () => void;
  icon: IconName;
  label: string;
  title: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={title}
      aria-label={title}
      aria-pressed={active}
      className={cn(
        "flex h-10 items-center gap-1.5 rounded-2xl px-3 text-sm font-bold transition active:scale-95",
        active ? "bg-brand-500 text-white shadow-pop" : "jm-glass text-ink-700 hover:text-brand-700",
      )}
    >
      <Icon name={icon} className="size-[18px]" />
      <span className="hidden sm:inline">{label}</span>
    </button>
  );
}

export function MapView({
  pins,
  onAreaChange,
  activeId,
  onHoverPin,
}: {
  pins: MapPin[];
  onAreaChange?: (poly: AreaPolygon | null) => void;
  activeId?: string | null;
  onHoverPin?: (id: string | null) => void;
}) {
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
  const activeStyle = MAP_STYLES.find((s) => s.id === styleId) ?? MAP_STYLES[0];
  const presentTypes = React.useMemo(
    () => Object.keys(TYPE_COLOR).filter((t) => pins.some((p) => p.vendor_type === t)),
    [pins],
  );

  return (
    <div
      className={cn(
        "jm-map relative w-full overflow-hidden bg-[#F7EBDD] ring-1 ring-ink-900/10",
        fullscreen ? "fixed inset-0 z-[70] h-[100dvh] rounded-none" : "h-[68vh] rounded-[1.75rem] shadow-pop lg:h-full",
      )}
    >
      <LeafletMap
        pins={markerPins}
        styleId={styleId}
        drawMode={drawMode}
        area={area}
        fullscreen={fullscreen}
        onAreaDrawn={handleAreaDrawn}
        activeId={activeId}
        onHoverPin={onHoverPin}
      />

      {/* Top controls (inline-start = right in RTL) */}
      <div className="pointer-events-none absolute right-3 top-3 z-[1000] flex flex-col items-end gap-2">
        <div className="pointer-events-auto flex gap-2">
          <div className="relative">
            <CtrlButton
              title="استایل نقشه"
              icon="layers"
              label={activeStyle.label}
              active={styleMenu}
              onClick={() => setStyleMenu((v) => !v)}
            />
            {styleMenu && (
              <div className="jm-glass absolute end-0 mt-2 w-52 overflow-hidden rounded-2xl p-1.5 shadow-pop">
                {MAP_STYLES.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => chooseStyle(s.id)}
                    className={cn(
                      "flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-right text-sm transition hover:bg-white",
                      s.id === styleId ? "bg-white font-bold text-brand-700" : "text-ink-700",
                    )}
                  >
                    <span className="size-6 shrink-0 rounded-lg ring-1 ring-ink-900/10" style={{ background: s.swatch }} />
                    <span className="flex-1">{s.label}</span>
                    {s.id === styleId && <Icon name="check" className="size-4 text-brand-600" strokeWidth={2.4} />}
                  </button>
                ))}
              </div>
            )}
          </div>

          <CtrlButton
            title="انتخاب محدوده روی نقشه"
            icon="lasso"
            label={drawMode ? "در حال رسم…" : "انتخاب محدوده"}
            active={drawMode}
            onClick={() => {
              setStyleMenu(false);
              setDrawMode((v) => !v);
            }}
          />

          <CtrlButton
            title={fullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"}
            icon={fullscreen ? "shrink" : "expand"}
            label={fullscreen ? "بستن" : "تمام‌صفحه"}
            active={fullscreen}
            onClick={() => setFullscreen((v) => !v)}
          />
        </div>

        {area && (
          <button
            onClick={() => setArea(null)}
            className="pointer-events-auto inline-flex items-center gap-1 rounded-full bg-brand-500 px-3 py-1.5 text-xs font-bold text-white shadow-pop transition hover:bg-brand-600"
          >
            <Icon name="close" className="size-3.5" strokeWidth={2.4} />
            پاک کردن محدوده
          </button>
        )}
      </div>

      {/* Legend (bottom, inline-start) */}
      {presentTypes.length > 1 && (
        <div className="jm-glass pointer-events-none absolute bottom-4 right-3 z-[1000] hidden flex-wrap gap-x-3 gap-y-1 rounded-2xl px-3 py-2 sm:flex">
          {presentTypes.map((t) => (
            <span key={t} className="inline-flex items-center gap-1.5 text-xs font-semibold text-ink-700">
              <span className="size-2.5 rounded-full ring-2 ring-white" style={{ background: TYPE_COLOR[t] }} />
              {vendorTypeLabels[t]}
            </span>
          ))}
        </div>
      )}

      {/* Draw-mode hint */}
      {drawMode && (
        <div className="pointer-events-none absolute inset-x-0 top-16 z-[999] flex justify-center">
          <span className="rounded-full bg-ink-900/85 px-4 py-1.5 text-xs font-semibold text-white shadow-pop backdrop-blur">
            دور محدوده‌ی موردنظرت روی نقشه خط بکش
          </span>
        </div>
      )}
    </div>
  );
}
