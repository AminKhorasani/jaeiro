"use client";
import * as React from "react";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import type { Phase } from "@/components/illustrations/HeroScene";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * "Moments" — a photo-led slider below the map hero. Each slide is a *moment* (a date night,
 * a quiet coffee, a slow breakfast, a night out with friends, a special occasion) and
 * leads straight into the places for it. It opens on the slide that fits the current
 * time in Tehran (decided on the server, so nothing flickers on hydration).
 *
 * Photos are self-hosted under /public/photos/hero (see public/photos/CREDITS.md).
 */

type Slide = {
  id: string;
  image: string;
  eyebrow: string;
  title: string;
  accent: string;
  text: string;
  cta: { label: string; href: string };
};

const SLIDES: Slide[] = [
  {
    id: "date",
    image: "/photos/hero/date.jpg",
    eyebrow: "یه شب دونفره",
    title: "برای یه دیت خوب،",
    accent: "جای درست رو پیدا کن",
    text: "کافه‌ها و رستوران‌هایی که بقیه برای دیت رفتن، تجربه‌شون رو نوشتن و دوباره برمی‌گردن.",
    cta: { label: "جاهای مناسب دیت", href: "/collections/cafes-for-date" },
  },
  {
    id: "cafe",
    image: "/photos/hero/cafe.jpg",
    eyebrow: "عصرهای آروم",
    title: "یه فنجون قهوه،",
    accent: "یه گوشه‌ی دنج",
    text: "کافه‌هایی که می‌شه ساعت‌ها توشون نشست، کتاب خوند، کار کرد یا فقط بود.",
    cta: { label: "کافه‌های دنج", href: "/collections/cozy-cafes" },
  },
  {
    id: "morning",
    image: "/photos/hero/morning.jpg",
    eyebrow: "صبح بخیر تهران",
    title: "روزت رو با",
    accent: "یه صبحونه‌ی خوب شروع کن",
    text: "از نیمرو و نون تازه تا صبحانه‌های مفصل آخر هفته؛ جاهایی که صبح‌ها شلوغن، بی‌دلیل نیست.",
    cta: { label: "جاهای صبحانه", href: "/vendors?tag=breakfast" },
  },
  {
    id: "gathering",
    image: "/photos/hero/gathering.jpg",
    eyebrow: "با رفقا",
    title: "دورهمی‌ها",
    accent: "جای بزرگ‌تری می‌خوان",
    text: "میزهای بزرگ، فضای گرم و تجربه‌ی واقعی گروه‌هایی که قبل از تو رفتن.",
    cta: { label: "جاهای دورهمی", href: "/vendors?tag=gathering" },
  },
  {
    id: "luxury",
    image: "/photos/hero/luxury.jpg",
    eyebrow: "برای مناسبت‌ها",
    title: "وقتی یه شب",
    accent: "باید بی‌نقص باشه",
    text: "رستوران‌های خاص با فضای چشم‌گیر، سرویس خوب و منوی ویژه — به انتخاب کامیونیتی.",
    cta: { label: "جاهای لوکس", href: "/vendors?tag=luxury" },
  },
];

/** Which moment to open on, by time of day in Tehran. */
const PHASE_START: Record<Phase, string> = {
  morning: "morning",
  noon: "gathering",
  evening: "cafe",
  night: "date",
};

const DURATION_MS = 7000;

export function MomentsSlider({ initialPhase }: { initialPhase: Phase }) {
  const startIndex = Math.max(0, SLIDES.findIndex((s) => s.id === PHASE_START[initialPhase]));
  const [index, setIndex] = React.useState(startIndex);
  const [hovered, setHovered] = React.useState(false);
  const [tabHidden, setTabHidden] = React.useState(false);
  const [reducedMotion, setReducedMotion] = React.useState(false);
  const swipeX = React.useRef<number | null>(null);

  const count = SLIDES.length;
  const go = React.useCallback((i: number) => setIndex(((i % count) + count) % count), [count]);
  const next = React.useCallback(() => go(index + 1), [go, index]);
  const prev = React.useCallback(() => go(index - 1), [go, index]);

  React.useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setReducedMotion(mq.matches);
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  // Autoplay is driven by the active progress bar's CSS animation (onAnimationEnd → next),
  // so pausing the animation pauses the slider and the bar always matches the timing.
  // Under reduced motion there is no autoplay at all; the controls still work.
  const autoplay = !reducedMotion;
  const paused = hovered || tabHidden;
  const slide = SLIDES[index];

  return (
    <section className="theme-light-vars relative mx-auto max-w-[1480px] sm:px-4" aria-roledescription="carousel" aria-label="لحظه‌هایی برای رفتن">
      <div
        className="relative h-[64svh] min-h-[460px] max-h-[640px] overflow-hidden bg-[#1f140c] sm:rounded-[2rem]"
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => setHovered(false)}
        onFocusCapture={() => setHovered(true)}
        onBlurCapture={() => setHovered(false)}
        onPointerDown={(e) => {
          if (e.pointerType !== "mouse") swipeX.current = e.clientX;
        }}
        onPointerUp={(e) => {
          if (swipeX.current == null) return;
          const dx = e.clientX - swipeX.current;
          swipeX.current = null;
          // RTL: dragging rightwards turns the page forward, like a Persian book.
          if (Math.abs(dx) > 50) (dx > 0 ? next : prev)();
        }}
      >
        {/* Slides */}
        {SLIDES.map((s, i) => {
          const active = i === index;
          return (
            <div
              key={s.id}
              aria-hidden={!active}
              className={cn(
                "absolute inset-0 transition-opacity duration-[1200ms] ease-in-out",
                active ? "z-[1] opacity-100" : "z-0 opacity-0",
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.image}
                alt=""
                className={cn("size-full object-cover", active && !reducedMotion && "hero-kenburns")}
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            </div>
          );
        })}

        {/* Legibility: warm espresso wash from the text side (right in RTL) + the bottom bar */}
        <div className="pointer-events-none absolute inset-0 z-[2] bg-gradient-to-l from-[#1f140c]/85 via-[#1f140c]/45 to-transparent" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[2] h-2/5 bg-gradient-to-t from-[#1f140c]/80 to-transparent" />

        {/* Content */}
        <div className="absolute inset-0 z-[3] flex flex-col justify-end pb-24 sm:justify-center sm:pb-12">
          <div className="container-app">
            <div key={slide.id} className="max-w-xl text-white">
              <span className="inline-flex animate-fade-up items-center gap-2 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-bold text-white backdrop-blur-md">
                <span className="size-1.5 rounded-full bg-brand-400" />
                {slide.eyebrow}
              </span>
              <h2
                className="mt-4 animate-fade-up text-[1.9rem] font-black leading-[1.3] !text-white sm:text-5xl sm:leading-[1.25]"
                style={{ animationDelay: "80ms" }}
              >
                {slide.title}
                <br />
                <span className="bg-gradient-to-l from-brand-200 via-brand-300 to-[#FFD9B8] bg-clip-text text-transparent">
                  {slide.accent}
                </span>
              </h2>
              <p
                className="mt-4 max-w-md animate-fade-up text-[15px] leading-8 text-white/80 sm:text-lg sm:leading-8"
                style={{ animationDelay: "160ms" }}
              >
                {slide.text}
              </p>

              <div className="mt-6 flex animate-fade-up flex-wrap items-center gap-3" style={{ animationDelay: "240ms" }}>
                <Link
                  href={slide.cta.href}
                  className="group inline-flex h-12 items-center gap-2 rounded-2xl bg-brand-500 px-5 font-bold !text-white shadow-[0_10px_30px_rgba(242,98,14,.45)] transition hover:bg-brand-600 active:scale-[0.97]"
                >
                  {slide.cta.label}
                  <Icon name="arrow-start" className="size-[18px] transition-transform group-hover:-translate-x-1" strokeWidth={2.2} />
                </Link>
                <Link
                  href="/#map"
                  className="inline-flex h-12 items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-5 font-bold !text-white backdrop-blur-md transition hover:bg-white/20"
                >
                  <Icon name="map" className="size-[18px]" />
                  روی نقشه
                </Link>
              </div>
            </div>

          </div>
        </div>

        {/* Bottom bar: story-style progress + arrows + community counters */}
        <div className="absolute inset-x-0 bottom-0 z-[4] pb-5">
          <div className="container-app flex items-end gap-4">
            <div className="flex flex-1 gap-2" role="tablist" aria-label="اسلایدها">
              {SLIDES.map((s, i) => {
                const active = i === index;
                const done = i < index;
                return (
                  <button
                    key={s.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    aria-label={s.eyebrow}
                    onClick={() => go(i)}
                    className="group/seg flex min-w-0 flex-1 flex-col gap-2 text-right"
                  >
                    <span
                      className={cn(
                        "hidden truncate text-xs font-bold transition-colors md:block",
                        active ? "text-white" : "text-white/55 group-hover/seg:text-white/85",
                      )}
                    >
                      {s.eyebrow}
                    </span>
                    <span className="relative h-[3px] w-full overflow-hidden rounded-full bg-white/25">
                      {active && autoplay ? (
                        <span
                          key={`${s.id}-${index}`}
                          className="hero-progress absolute inset-y-0 right-0 rounded-full bg-white"
                          style={{ animationDuration: `${DURATION_MS}ms`, animationPlayState: paused ? "paused" : "running" }}
                          onAnimationEnd={() => {
                            // Reduced motion shortens every animation to ~0ms; never let that spin the slider.
                            if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) next();
                          }}
                        />
                      ) : (
                        <span className={cn("absolute inset-0 rounded-full bg-white", active || done ? "opacity-100" : "opacity-0")} />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Arrows: desktop only — on phones the floating "+" sits here, and swipe does the job. */}
            <div className="hidden shrink-0 items-center gap-2 sm:flex">
              <span className="me-1 hidden text-sm font-bold text-white/70 tnum sm:inline">
                {toFaDigits(String(index + 1).padStart(2, "0"))}
                <span className="mx-1 text-white/35">/</span>
                {toFaDigits(String(count).padStart(2, "0"))}
              </span>
              <button
                type="button"
                onClick={prev}
                aria-label="اسلاید قبلی"
                className="flex size-10 items-center justify-center rounded-full border border-white/30 bg-white/10 text-white backdrop-blur-md transition hover:bg-white/25"
              >
                <Icon name="chevron-end" className="size-5" />
              </button>
              <button
                type="button"
                onClick={next}
                aria-label="اسلاید بعدی"
                className="flex size-10 items-center justify-center rounded-full bg-white text-ink-900 transition hover:bg-brand-50"
              >
                <Icon name="chevron-start" className="size-5" />
              </button>
            </div>
          </div>


        </div>
      </div>
    </section>
  );
}
