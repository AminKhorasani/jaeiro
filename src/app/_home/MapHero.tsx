"use client";
import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type L from "leaflet";
import { Icon } from "@/components/ui/Icon";
import { LogoGlyph } from "@/components/brand/Logo";
import { LogoLoader } from "@/components/brand/LogoLoader";
import { OccasionIcon } from "@/components/illustrations/OccasionIcon";
import type { Phase } from "@/components/illustrations/HeroScene";
import { pointInPolygon, type AreaPolygon } from "@/components/map/types";
import { directionsUrl } from "@/components/map/provider";
import {
  MOODS,
  PRIMARY_COUNT,
  matchVendors,
  moodToFilter,
  parseWish,
  type HeroVendor,
  type MoodFilter,
  type MoodGroup,
} from "@/lib/occasions";
import { TYPE_COLOR, isPlaceholder, thumbFor, vendorCover } from "@/lib/art";
import { priceRangeLabels, vendorTypeLabels } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * Home hero = the product's map. Everything happens here, in place:
 *   • a dock that switches between «حال‌وهوا» (moods) and «غذا» (food); the places in the
 *     chosen category light up, the rest go dark
 *   • a free-text wish search understood against our own tags (lib/occasions.ts)
 *   • fullscreen grows the same map to the whole viewport with a motion (no navigation)
 *   • «انتخاب روی نقشه» lasso, «نزدیک من», zoom — all on this map
 *   • tapping a place opens its card over the map
 * Only explicit links in the place card (full page, directions) leave the page.
 */

const HeroMap = dynamic(() => import("./HeroMap"), {
  ssr: false,
  // The animated logo is an overlay in MapHero (it must finish its cycle), not this fallback.
  loading: () => <div className="size-full bg-hero" />,
});

/** Category to open on, by time of day in Tehran (server-decided → no hydration flicker). */
const PHASE_MOOD: Record<Phase, string> = { morning: "breakfast", noon: "budget", evening: "date", night: "gathering" };

const WISHES = ["یه کافه‌ی دنج برای دیت…", "جایی برای دیدن فوتبال با رفقا…", "یه صبحونه‌ی خوب تو تجریش…", "برگر خوب و به‌صرفه…"];

const EASE = "cubic-bezier(.2,.8,.2,1)";
const FS_MS = 620;

function useRotating(items: string[], ms = 3200) {
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % items.length), ms);
    return () => window.clearInterval(id);
  }, [items.length, ms]);
  return items[i];
}

function PriceBars({ level }: { level: number }) {
  const label = `قیمت: ${priceRangeLabels[level] ?? ""}`;
  return (
    <span className="inline-flex items-end gap-[3px]" title={label} aria-label={label} role="img">
      {[1, 2, 3, 4].map((n) => (
        <span key={n} className={cn("w-[4px] rounded-full", n <= level ? "bg-brand-400" : "bg-hero-fg/20")} style={{ height: `${5 + n * 2.5}px` }} />
      ))}
    </span>
  );
}

/** The selected place, as a card floating over the map. */
function PlaceCard({ v, onClose }: { v: HeroVendor; onClose: () => void }) {
  const cover = vendorCover({ slug: v.slug, image: v.image, vendor_type: v.vendor_type, tags: v.tag_names });
  const color = TYPE_COLOR[v.vendor_type] ?? TYPE_COLOR.restaurant;
  return (
    <div
      key={v.id}
      role="dialog"
      aria-label={v.name}
      className="jh-card w-full overflow-hidden rounded-[1.6rem] border border-hero-fg/10 bg-hero-panel/95 text-hero-fg shadow-[0_24px_70px_rgba(60,30,10,.22)] dark:shadow-[0_24px_70px_rgba(0,0,0,.55)] backdrop-blur-xl sm:w-[22rem]"
    >
      <div className={cn("relative aspect-[2.3/1] w-full overflow-hidden sm:aspect-[16/9]", cover.tint)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={cover.src} alt={cover.illustrated ? "" : v.name} className="size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-black/20 dark:from-hero-panel dark:via-hero-panel/10" />
        <button
          type="button"
          onClick={onClose}
          aria-label="بستن"
          className="absolute left-3 top-3 flex size-9 items-center justify-center rounded-full bg-black/45 text-white backdrop-blur-md transition hover:bg-black/65"
        >
          <Icon name="close" className="size-4" strokeWidth={2.2} />
        </button>
        <span className="absolute right-3 top-3 inline-flex items-center gap-1.5 rounded-full bg-white/90 px-2.5 py-1 text-[11px] font-bold text-ink-800">
          <span className="size-1.5 rounded-full" style={{ background: color }} />
          {vendorTypeLabels[v.vendor_type] ?? v.vendor_type}
        </span>
        <div className="absolute inset-x-4 bottom-3">
          <h3 className="truncate text-xl font-black !text-white">{v.name}</h3>
          <div className="mt-1 flex items-center gap-2 text-xs text-white/75">
            {v.avg_rating > 0 ? (
              <span className="inline-flex items-center gap-1 font-bold text-white">
                <Icon name="star" className="size-3.5 fill-warning text-warning" strokeWidth={1.4} />
                <span className="tnum">{toFaDigits(v.avg_rating.toFixed(1))}</span>
                {v.reviews_count > 0 && <span className="font-medium text-white/60">({toFaDigits(v.reviews_count)} تجربه)</span>}
              </span>
            ) : (
              <span className="font-bold text-brand-300">جدید</span>
            )}
            {v.price_range ? <PriceBars level={v.price_range} /> : null}
          </div>
        </div>
      </div>

      <div className="space-y-3 p-4 pt-3">
        {(v.neighborhood || v.address) && (
          <p className="flex items-start gap-1.5 text-sm leading-6 text-hero-fg/70">
            <Icon name="pin" className="mt-1 size-4 shrink-0 text-brand-500 dark:text-brand-300" />
            <span>{[v.neighborhood, v.address].filter(Boolean).join(" · ")}</span>
          </p>
        )}
        {v.tag_names.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {v.tag_names.slice(0, 4).map((t) => (
              <span key={t} className="rounded-full border border-hero-fg/10 bg-hero-fg/[.06] px-2.5 py-0.5 text-xs text-hero-fg/80">
                {t}
              </span>
            ))}
          </div>
        )}
        <div className="flex gap-2 pt-1">
          <Link
            href={`/vendors/${v.slug}`}
            className="flex h-11 flex-1 items-center justify-center gap-1.5 rounded-2xl bg-brand-500 text-sm font-bold !text-white shadow-[0_8px_24px_rgba(242,98,14,.4)] transition hover:bg-brand-600"
          >
            تجربه‌ها و جزئیات
            <Icon name="arrow-start" className="size-4" strokeWidth={2.2} />
          </Link>
          <a
            href={directionsUrl(v.latitude, v.longitude)}
            target="_blank"
            rel="noreferrer"
            className="flex h-11 items-center gap-1.5 rounded-2xl border border-hero-fg/15 px-4 text-sm font-bold !text-hero-fg/90 transition hover:border-brand-400/60"
          >
            <Icon name="compass" className="size-4" />
            مسیر
          </a>
        </div>
      </div>
    </div>
  );
}

export function MapHero({
  vendors,
  initialPhase,
  initialTag,
  stats,
}: {
  vendors: HeroVendor[];
  initialPhase: Phase;
  /** Preselect a category from the URL (e.g. old /map?tag=… links). */
  initialTag?: string | null;
  stats: { vendors: number; reviews: number; members: number };
}) {
  const router = useRouter();

  const initialMood =
    (initialTag && MOODS.find((m) => m.tags[0] === initialTag)) || MOODS.find((m) => m.id === PHASE_MOOD[initialPhase]);
  const [group, setGroup] = React.useState<MoodGroup>(initialMood?.group ?? "mood");
  const [moodId, setMoodId] = React.useState<string | null>(initialMood?.id ?? null);
  const [wish, setWish] = React.useState<MoodFilter | null>(
    initialTag && !MOODS.some((m) => m.tags[0] === initialTag) ? { label: initialTag, tags: [initialTag] } : null,
  );
  const [text, setText] = React.useState("");
  const [more, setMore] = React.useState(false);
  const [area, setArea] = React.useState<AreaPolygon | null>(null);
  const [drawMode, setDrawMode] = React.useState(false);
  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [map, setMap] = React.useState<L.Map | null>(null);

  /* ── intro loader: the logo animation always finishes a full cycle before the map shows ── */
  const mapReadyRef = React.useRef(false);
  mapReadyRef.current = map !== null;
  const [loaderHiding, setLoaderHiding] = React.useState(false);
  const [loaderGone, setLoaderGone] = React.useState(false);
  const revealed = loaderGone || loaderHiding;
  // Called at the end of every animation cycle (the slice is back in the «ج»): leave only
  // there, and only once the map is ready, so the animation is never cut mid-motion.
  const onLoaderCycle = React.useCallback((e: React.AnimationEvent) => {
    if (e.animationName === "jl-slice" && mapReadyRef.current) setLoaderHiding(true);
  }, []);
  React.useEffect(() => {
    // Reduced motion: there is no cycle to wait for — reveal as soon as the map is ready.
    if (map && window.matchMedia("(prefers-reduced-motion: reduce)").matches) setLoaderHiding(true);
  }, [map]);
  React.useEffect(() => {
    // Safety net: never trap the visitor behind the loader if the map fails to load.
    const t = window.setTimeout(() => setLoaderHiding(true), 12000);
    return () => window.clearTimeout(t);
  }, []);
  const [locating, setLocating] = React.useState(false);
  const [toast, setToast] = React.useState<string | null>(null);
  const rotating = useRotating(WISHES);
  const fsRef = React.useRef(false);

  /* ── filtering ── */
  const filter = React.useMemo(() => {
    if (wish) return wish;
    const m = MOODS.find((x) => x.id === moodId);
    return m ? moodToFilter(m) : null;
  }, [wish, moodId]);
  const { items: matches, exact } = React.useMemo(() => matchVendors(vendors, filter), [vendors, filter]);
  const lit = React.useMemo(() => {
    if (!filter && !area) return null;
    const base = filter ? matches : vendors;
    return area ? base.filter((v) => pointInPolygon(v.latitude, v.longitude, area)) : base;
  }, [filter, area, matches, vendors]);
  const litIds = React.useMemo(() => (lit ? lit.map((v) => v.id) : null), [lit]);
  const frameKey = `${filter?.label ?? "-"}|${area ? area.length : 0}|${litIds?.join(",") ?? "all"}`;
  const counts = React.useMemo(
    () => Object.fromEntries(MOODS.map((m) => [m.id, matchVendors(vendors, moodToFilter(m)).items.length])),
    [vendors],
  );
  const groupMoods = MOODS.filter((m) => m.group === group);
  const visibleMoods = more ? groupMoods : groupMoods.slice(0, PRIMARY_COUNT);
  const selectedMood = MOODS.find((m) => m.id === moodId);
  const selected = vendors.find((v) => v.id === selectedId) ?? null;

  const flash = React.useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 3200);
  }, []);

  function pickMood(id: string) {
    setWish(null);
    setText("");
    setSelectedId(null);
    setMoodId((cur) => (cur === id ? null : id));
  }

  function switchGroup(g: MoodGroup) {
    if (g === group) return;
    setGroup(g);
    setMore(false);
    setMoodId(null);
    setWish(null);
    setSelectedId(null);
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    const parsed = parseWish(value);
    if (!parsed) {
      router.push(`/vendors?q=${encodeURIComponent(value)}`);
      return;
    }
    const single = MOODS.find(
      (m) => !parsed.type && !parsed.minRating && parsed.tags.length === 1 && m.tags.length === 1 && m.tags[0] === parsed.tags[0],
    );
    setSelectedId(null);
    if (single) {
      setGroup(single.group);
      setMoodId(single.id);
      setWish(null);
    } else {
      setMoodId(null);
      setWish(parsed);
    }
  }

  /* ── selecting a place: fly to it and open its card ── */
  const selectPlace = React.useCallback(
    (id: string | null) => {
      setSelectedId(id);
      if (!id || !map) return;
      const v = vendors.find((x) => x.id === id);
      if (!v) return;
      const zoom = Math.max(map.getZoom(), 15);
      // Phones: the card sits over the top half of the map, so aim the pin into the lower half.
      // Embedded, the gap between card and dock is small; fullscreen has far more room.
      const offsetY = window.innerWidth < 640 ? map.getSize().y * (fsRef.current ? 0.2 : 0.1) : 0;
      const target = map.unproject(map.project([v.latitude, v.longitude], zoom).subtract([0, offsetY]), zoom);
      map.flyTo(target, zoom, { duration: 0.8 });
    },
    [map, vendors],
  );

  /* ── «نزدیک من»: browser Geolocation only ── */
  React.useEffect(() => {
    if (!map) return;
    let me: L.Marker | null = null;
    const found = async (e: L.LocationEvent) => {
      setLocating(false);
      const Lf = (await import("leaflet")).default;
      me?.remove();
      me = Lf.marker(e.latlng, {
        interactive: false,
        icon: Lf.divIcon({ className: "jm-marker-wrap", html: '<span class="jm-me"></span>', iconSize: [22, 22], iconAnchor: [11, 11] }),
      }).addTo(map);
    };
    const failed = () => {
      setLocating(false);
      flash("موقعیتت پیدا نشد؛ دسترسی لوکیشن مرورگر رو چک کن.");
    };
    map.on("locationfound", found);
    map.on("locationerror", failed);
    return () => {
      map.off("locationfound", found);
      map.off("locationerror", failed);
      me?.remove();
    };
  }, [map, flash]);

  /* ── fullscreen in place, with a motion (FLIP from the embedded box to the viewport) ── */
  const holderRef = React.useRef<HTMLDivElement>(null);
  const [fullscreen, setFullscreen] = React.useState(false);
  fsRef.current = fullscreen;
  const [stageStyle, setStageStyle] = React.useState<React.CSSProperties | null>(null);
  const animating = React.useRef(false);

  const rectStyle = (r: DOMRect, transition: boolean): React.CSSProperties => ({
    position: "fixed",
    top: r.top,
    left: r.left,
    width: r.width,
    height: r.height,
    zIndex: 90,
    transition: transition
      ? `top ${FS_MS}ms ${EASE}, left ${FS_MS}ms ${EASE}, width ${FS_MS}ms ${EASE}, height ${FS_MS}ms ${EASE}`
      : "none",
  });

  const openFullscreen = React.useCallback(() => {
    const holder = holderRef.current;
    if (!holder || animating.current) return;
    animating.current = true;
    const r = holder.getBoundingClientRect();
    setStageStyle(rectStyle(r, false));
    setFullscreen(true);
    requestAnimationFrame(() =>
      requestAnimationFrame(() => setStageStyle({ ...rectStyle(r, true), top: 0, left: 0, width: "100vw", height: "100dvh" })),
    );
    window.setTimeout(() => (animating.current = false), FS_MS);
  }, []);

  const closeFullscreen = React.useCallback(() => {
    const holder = holderRef.current;
    if (!holder || animating.current) return;
    animating.current = true;
    setDrawMode(false);
    setStageStyle(rectStyle(holder.getBoundingClientRect(), true));
    window.setTimeout(() => {
      setStageStyle(null);
      setFullscreen(false);
      animating.current = false;
    }, FS_MS);
  }, []);

  React.useEffect(() => {
    if (!fullscreen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (drawMode) setDrawMode(false);
      else if (selectedId) setSelectedId(null);
      else closeFullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [fullscreen, drawMode, selectedId, closeFullscreen]);

  const handleAreaDrawn = React.useCallback((poly: AreaPolygon) => {
    setArea(poly);
    setDrawMode(false);
    setSelectedId(null);
  }, []);

  React.useEffect(() => {
    if (filter && !matches.length) flash("فعلاً جایی با این حال‌وهوا ثبت نشده.");
    else if (filter && !exact) flash("دقیقاً همینی که گفتی نبود؛ نزدیک‌ترین‌ها رو روشن کردیم.");
  }, [filter, matches.length, exact, flash]);
  React.useEffect(() => {
    if (area && lit && !lit.length) flash("توی این محدوده جایی نیست؛ محدوده رو بزرگ‌تر بکش.");
  }, [area, lit, flash]);

  const placeholder = selectedMood && !wish ? selectedMood.example : rotating;
  const round =
    "flex size-10 items-center justify-center rounded-full border border-hero-fg/15 bg-hero-panel/75 text-hero-fg/90 shadow-[0_6px_18px_rgba(60,30,10,.12)] backdrop-blur-md transition hover:border-brand-400/60 hover:text-hero-fg active:scale-95 dark:shadow-none";

  function focusPlace(id: string) {
    holderRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    window.setTimeout(() => selectPlace(id), 350);
  }

  return (
    <section id="map" className="theme-light-vars jh-scope relative scroll-mt-16 bg-hero text-hero-fg" aria-label="نقشه‌ی جایی‌رو">
      {/* ───────── MAP STAGE (holder keeps the space while the stage goes fullscreen) ───────── */}
      <div ref={holderRef} className="relative h-[72svh] min-h-[540px] max-h-[840px]">
        <div className="absolute inset-0 overflow-hidden bg-hero" style={stageStyle ?? undefined}>
          <HeroMap
            vendors={vendors}
            litIds={litIds}
            selectedId={selectedId}
            onSelect={selectPlace}
            drawMode={drawMode}
            area={area}
            onAreaDrawn={handleAreaDrawn}
            fullscreen={fullscreen}
            dockSpace={fullscreen ? 250 : 230}
            frameKey={frameKey}
            onMap={setMap}
            revealed={revealed}
          />

          {/* depth: vignette + fade into the headline band (embedded only) */}
          <div className="pointer-events-none absolute inset-0 z-[401] bg-[radial-gradient(60%_55%_at_50%_40%,transparent_40%,rgb(var(--hero)/.55)_100%)]" />
          <div
            className={cn(
              "pointer-events-none absolute inset-x-0 bottom-0 z-[401] h-56 bg-gradient-to-t from-hero via-hero/80 to-transparent transition-opacity duration-500",
              fullscreen ? "opacity-40" : "opacity-100",
            )}
          />

          {/* ───────── CONTROLS (all in place) ───────── */}
          <div className="absolute right-3 top-3 z-[1002] flex flex-col items-start gap-2.5 sm:right-4 sm:top-1/2 sm:-translate-y-1/2">
            <button
              type="button"
              onClick={fullscreen ? closeFullscreen : openFullscreen}
              title={fullscreen ? "کوچک کردن نقشه" : "تمام‌صفحه"}
              aria-label={fullscreen ? "کوچک کردن نقشه" : "تمام‌صفحه"}
              aria-pressed={fullscreen}
              className={cn(round, fullscreen && "border-brand-400/70 text-brand-600 dark:text-brand-200")}
            >
              <Icon name={fullscreen ? "shrink" : "expand"} className="size-[18px]" />
            </button>
            <button
              type="button"
              title="نزدیک من"
              aria-label="نزدیک من"
              onClick={() => {
                if (!map) return;
                setLocating(true);
                map.locate({ setView: true, maxZoom: 15 });
              }}
              className={round}
            >
              <Icon name="locate" className={cn("size-[18px]", locating && "animate-spin text-brand-500 dark:text-brand-300")} />
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedId(null);
                setDrawMode((v) => !v);
              }}
              aria-pressed={drawMode}
              title="انتخاب محدوده روی نقشه"
              className={cn(
                "inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-bold transition active:scale-95 sm:px-4",
                drawMode
                  ? "bg-white text-brand-700 shadow-[0_8px_24px_rgba(60,30,10,.18)] dark:shadow-[0_8px_24px_rgba(255,255,255,.25)]"
                  : "bg-brand-500 text-white shadow-[0_8px_24px_rgba(242,98,14,.45)] hover:bg-brand-600",
              )}
            >
              <Icon name="lasso" className="size-[18px]" />
              <span className="hidden sm:inline">{drawMode ? "دور محدوده خط بکش…" : "انتخاب روی نقشه"}</span>
            </button>
            {area && (
              <button
                type="button"
                onClick={() => setArea(null)}
                className="inline-flex h-9 items-center gap-1 rounded-full border border-brand-400/50 bg-hero-panel/80 px-3 text-xs font-bold text-brand-600 backdrop-blur-md transition hover:bg-hero-panel dark:text-brand-200"
              >
                <Icon name="close" className="size-3.5" strokeWidth={2.4} />
                پاک کردن محدوده
              </button>
            )}
            <div className="hidden flex-col overflow-hidden rounded-2xl border border-hero-fg/15 bg-hero-panel/75 text-hero-fg/90 shadow-[0_6px_18px_rgba(60,30,10,.12)] backdrop-blur-md sm:flex dark:shadow-none">
              <button type="button" aria-label="بزرگ‌نمایی" onClick={() => map?.zoomIn()} className="flex size-10 items-center justify-center hover:text-hero-fg">
                <Icon name="plus" className="size-[18px]" />
              </button>
              <span className="mx-2 h-px bg-hero-fg/15" />
              <button type="button" aria-label="کوچک‌نمایی" onClick={() => map?.zoomOut()} className="flex size-10 items-center justify-center hover:text-hero-fg">
                <Icon name="minus" className="size-[18px]" />
              </button>
            </div>
          </div>

          {/* draw hint / toasts */}
          {(drawMode || toast) && (
            <div className="pointer-events-none absolute inset-x-0 top-4 z-[1002] flex justify-center px-16">
              <span className="animate-fade-up rounded-full bg-black/70 px-4 py-2 text-center text-xs font-semibold text-white shadow-pop backdrop-blur">
                {drawMode ? "با انگشت یا موس دور محدوده‌ی موردنظرت خط بکش" : toast}
              </span>
            </div>
          )}

          {/* ───────── PLACE CARD ───────── */}
          {selected && (
            <div className="absolute inset-x-3 top-3 z-[1003] sm:inset-x-auto sm:left-4 sm:top-4">
              <PlaceCard v={selected} onClose={() => setSelectedId(null)} />
            </div>
          )}

          {/* ───────── DOCK + SEARCH ───────── */}
          <div className={cn("absolute inset-x-0 z-[1001] px-3", fullscreen ? "bottom-6" : "bottom-5")}>
            <div className="mx-auto flex max-w-2xl flex-col items-center gap-2.5">
              {/* group switch: moods ↔ food */}
              <div className="flex rounded-full border border-hero-fg/10 bg-hero-panel/80 p-1 text-xs font-bold shadow-[0_6px_18px_rgba(60,30,10,.1)] backdrop-blur-xl dark:shadow-none" role="tablist" aria-label="نوع دسته‌بندی">
                {(
                  [
                    ["mood", "حال‌وهوا"],
                    ["food", "غذا"],
                  ] as [MoodGroup, string][]
                ).map(([g, label]) => (
                  <button
                    key={g}
                    type="button"
                    role="tab"
                    aria-selected={group === g}
                    onClick={() => switchGroup(g)}
                    className={cn(
                      "rounded-full px-4 py-1.5 transition duration-300",
                      group === g ? "bg-hero-fg text-hero shadow" : "text-hero-fg/60 hover:text-hero-fg",
                    )}
                  >
                    {label}
                  </button>
                ))}
              </div>

              {/* category dock */}
              <div className="max-w-full overflow-x-auto rounded-[1.6rem] border border-hero-fg/10 bg-hero-panel/80 p-1.5 shadow-[0_20px_60px_rgba(60,30,10,.18)] backdrop-blur-xl no-scrollbar dark:shadow-[0_20px_60px_rgba(0,0,0,.5)]">
                <div key={group} className="flex animate-fade-up items-stretch gap-1" role="radiogroup" aria-label={group === "food" ? "غذا" : "حال‌وهوا"}>
                  {visibleMoods.map((m) => {
                    const active = m.id === moodId && !wish;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => pickMood(m.id)}
                        className={cn(
                          "group relative flex w-[4.7rem] shrink-0 flex-col items-center justify-center gap-1 rounded-[1.15rem] px-1.5 pb-2 pt-2.5 text-[11px] font-bold transition duration-300",
                          active
                            ? "bg-gradient-to-b from-brand-400 to-brand-600 text-white shadow-[0_8px_24px_rgba(242,98,14,.5)]"
                            : "text-hero-fg/70 hover:bg-hero-fg/[.07] hover:text-hero-fg",
                        )}
                      >
                        {active && (
                          <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-white px-1.5 text-[10px] font-extrabold leading-4 text-brand-700 shadow tnum">
                            {toFaDigits(counts[m.id] ?? 0)}
                          </span>
                        )}
                        <span className={cn("flex size-8 items-center justify-center overflow-hidden rounded-xl", active ? "bg-white/95" : "bg-hero-fg/[.06]")}>
                          {m.art ? (
                            <OccasionIcon name={m.art} className="size-7" />
                          ) : m.img ? (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={m.img} alt="" className="size-8 object-contain transition-transform duration-300 group-hover:scale-110" />
                          ) : (
                            <Icon name={m.icon ?? "sparkles"} className={cn("size-[18px]", active ? "text-brand-600" : "text-brand-500 dark:text-brand-300")} />
                          )}
                        </span>
                        <span className="whitespace-nowrap">{m.label}</span>
                      </button>
                    );
                  })}
                  {groupMoods.length > PRIMARY_COUNT && (
                    <button
                      type="button"
                      onClick={() => setMore((v) => !v)}
                      aria-expanded={more}
                      className="flex w-[4.2rem] shrink-0 flex-col items-center justify-center gap-1 rounded-[1.15rem] px-1.5 pb-2 pt-2.5 text-[11px] font-bold text-hero-fg/60 transition hover:bg-hero-fg/[.07] hover:text-hero-fg"
                    >
                      <span className="flex size-8 items-center justify-center rounded-xl bg-hero-fg/[.06]">
                        <Icon name={more ? "minus" : "plus"} className="size-[18px]" />
                      </span>
                      {more ? "کمتر" : "بیشتر"}
                    </button>
                  )}
                </div>
              </div>

              {/* wish search — gradient brand ring, logo as the send button */}
              <form onSubmit={onSubmit} role="search" className="w-full">
                <div className="rounded-[1.7rem] bg-gradient-to-l from-brand-400 via-[#FFC59B] to-brand-600 p-[1.5px] shadow-[0_18px_50px_rgba(242,98,14,.25)]">
                  <div className="flex items-center gap-2 rounded-[calc(1.7rem-1.5px)] bg-hero-panel/95 p-1.5 ps-5 backdrop-blur-xl">
                    <input
                      type="search"
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      placeholder={placeholder}
                      aria-label="بگو دنبال چه جور جایی هستی"
                      className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-hero-fg outline-none placeholder:text-hero-fg/40"
                    />
                    <button
                      type="submit"
                      aria-label="پیدا کن"
                      className={cn(
                        "jh-send group flex size-12 shrink-0 items-center justify-center rounded-full bg-canvas transition active:scale-95",
                        text.trim() && "is-ready",
                      )}
                    >
                      <LogoGlyph className="h-7 w-auto" title="پیدا کن" />
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>

          {/* ───────── INTRO LOADER (over everything in the stage until its cycle ends) ───────── */}
          {!loaderGone && (
            <div
              className={cn(
                "absolute inset-0 z-[1100] flex items-center justify-center bg-hero transition-opacity duration-500 ease-out",
                loaderHiding ? "pointer-events-none opacity-0" : "opacity-100",
              )}
              onAnimationIteration={onLoaderCycle}
              onTransitionEnd={(e) => {
                if (e.target === e.currentTarget && loaderHiding) setLoaderGone(true);
              }}
            >
              <LogoLoader tone="hero" label="نقشه‌ی تهران داره باز می‌شه" />
            </div>
          )}
        </div>
      </div>

      {/* ───────── HEADLINE + RESULTS ───────── */}
      <div className="relative">
        <LogoGlyph
          animate="none"
          title=""
          className="pointer-events-none absolute -top-10 left-1/2 h-[26rem] w-auto -translate-x-1/2 text-hero-fg opacity-[.025]"
        />
        <div className="container-app relative pb-14 pt-4 text-center">
          <h1 className="mx-auto max-w-3xl text-[1.9rem] font-black leading-[1.45] !text-hero-fg sm:text-5xl sm:leading-[1.35]">
            بگو چه حالی داری،
            <br />
            <span className="relative inline-flex items-baseline gap-2.5">
              <LogoGlyph animate="loop" className="h-[0.78em] w-auto translate-y-[0.06em]" title="" />
              <span className="bg-gradient-to-l from-brand-500 via-brand-400 to-brand-700 bg-clip-text dark:from-brand-300 dark:via-[#FFC59B] dark:to-brand-500 text-transparent">جایی‌رو</span>
            </span>{" "}
            جاش رو پیدا می‌کنه.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-8 text-hero-fg/65 sm:text-base">
            از دونفره و دورهمی تا یه برگر خوب؛ دسته رو عوض کن، جاهاش روی نقشه روشن می‌شن. روی هر جا بزنی کارتش همین‌جا باز می‌شه.
          </p>

          {/* results for the current category / wish / area — tapping one opens it on the map */}
          {lit && lit.length > 0 && (
            <div className="mx-auto mt-8 max-w-5xl">
              <div className="mb-3 flex items-center justify-between gap-3 text-sm text-hero-fg/70">
                <span>
                  <b className="text-hero-fg tnum">{toFaDigits(lit.length)}</b> جا
                  {filter ? <> برای «{filter.label}»</> : null}
                  {area ? <> در محدوده‌ی انتخابی</> : null}
                </span>
              </div>
              <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 text-right no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
                {lit.slice(0, 8).map((v) => {
                  const cover = vendorCover({ slug: v.slug, image: v.image, vendor_type: v.vendor_type, tags: v.tag_names });
                  return (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => focusPlace(v.id)}
                      className={cn(
                        "group flex w-64 shrink-0 items-center gap-3 rounded-2xl border bg-white/80 p-2 text-right transition hover:border-brand-400/50 hover:bg-white sm:w-auto dark:bg-white/[.05] dark:hover:bg-white/[.09]",
                        v.id === selectedId ? "border-brand-400/70" : "border-hero-fg/10",
                      )}
                    >
                      <span className={cn("size-14 shrink-0 overflow-hidden rounded-xl", cover.tint)}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={isPlaceholder(v.image) ? cover.src : thumbFor(cover.src)}
                          alt=""
                          className="size-full object-cover transition duration-500 group-hover:scale-110"
                          loading="lazy"
                        />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate font-bold text-hero-fg">{v.name}</span>
                        <span className="mt-0.5 flex items-center gap-1.5 text-xs text-hero-fg/55">
                          {v.avg_rating > 0 && (
                            <span className="inline-flex items-center gap-0.5 font-bold text-hero-fg/85 tnum">
                              <Icon name="star" className="size-3 fill-warning text-warning" strokeWidth={1.4} />
                              {toFaDigits(v.avg_rating.toFixed(1))}
                            </span>
                          )}
                          {v.neighborhood && <span className="truncate">{v.neighborhood}</span>}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <dl className="mx-auto mt-10 flex max-w-md items-center justify-center divide-x divide-x-reverse divide-hero-fg/10 text-center">
            {[
              { k: "جای ثبت‌شده", v: stats.vendors },
              { k: "تجربه‌ی واقعی", v: stats.reviews },
              { k: "عضو کامیونیتی", v: stats.members },
            ].map((s) => (
              <div key={s.k} className="flex-1 px-4">
                <dd className="text-2xl font-black text-hero-fg tnum">{toFaDigits(s.v)}</dd>
                <dt className="mt-0.5 text-xs text-hero-fg/50">{s.k}</dt>
              </div>
            ))}
          </dl>
        </div>
        <div className="to-page-canvas h-16 bg-gradient-to-b from-hero" />
      </div>
    </section>
  );
}
