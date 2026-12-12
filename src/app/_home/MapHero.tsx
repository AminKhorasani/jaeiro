"use client";
import * as React from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Icon } from "@/components/ui/Icon";
import { LogoGlyph } from "@/components/brand/Logo";
import { OccasionIcon } from "@/components/illustrations/OccasionIcon";
import type { Phase } from "@/components/illustrations/HeroScene";
import { MOODS, PRIMARY_MOODS, parseWish, matchVendors, type HeroVendor, type MoodFilter } from "@/lib/occasions";
import { isPlaceholder, thumbFor, vendorCover } from "@/lib/art";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * Home hero: a live "Tehran at night" map with a mood dock and a say-it-in-your-own-words
 * search. Pick a mood or type a wish («یه کافه‌ی دنج برای دیت»): the matching places turn
 * into glowing pizza slices — the cut-out of the «ج» logo — and the map flies to them.
 * Free text is understood against our own tag vocabulary (lib/occasions.ts); anything it
 * cannot place falls through to the full-text search on /vendors.
 */

const HeroMap = dynamic(() => import("./HeroMap"), {
  ssr: false,
  loading: () => (
    <div className="flex size-full items-center justify-center bg-[#16100b]">
      <LogoGlyph animate="loop" className="h-14 w-auto opacity-80" title="در حال بارگذاری نقشه" />
    </div>
  ),
});

/** Mood to open on, by time of day in Tehran (decided on the server → no hydration flicker). */
const PHASE_MOOD: Record<Phase, string> = { morning: "breakfast", noon: "budget", evening: "date", night: "gathering" };

/** Example wishes cycled in the search placeholder when no mood is selected. */
const WISHES = ["یه کافه‌ی دنج برای دیت…", "جایی برای دیدن فوتبال با رفقا…", "یه صبحونه‌ی خوب تو تجریش…", "برگر خوب و به‌صرفه…"];

function useRotating(items: string[], ms = 3200) {
  const [i, setI] = React.useState(0);
  React.useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => setI((n) => (n + 1) % items.length), ms);
    return () => window.clearInterval(id);
  }, [items.length, ms]);
  return items[i];
}

function moodFilter(id: string): MoodFilter | null {
  const m = MOODS.find((x) => x.id === id);
  return m ? { label: m.label, tags: m.tags, type: m.type } : null;
}

/** "See all" link for a filter, onto the /vendors browse page. */
function browseHref(f: MoodFilter): string {
  const p = new URLSearchParams();
  if (f.type) p.set("type", f.type);
  if (f.tags[0]) p.set("tag", f.tags[0]);
  if (!f.type && !f.tags.length) p.set("q", f.label);
  return `/vendors?${p.toString()}`;
}

export function MapHero({
  vendors,
  initialPhase,
  stats,
}: {
  vendors: HeroVendor[];
  initialPhase: Phase;
  stats: { vendors: number; reviews: number; members: number };
}) {
  const router = useRouter();
  const [moodId, setMoodId] = React.useState<string | null>(PHASE_MOOD[initialPhase]);
  const [wish, setWish] = React.useState<MoodFilter | null>(null);
  const [text, setText] = React.useState("");
  const [more, setMore] = React.useState(false);
  const [note, setNote] = React.useState<string | null>(null);
  const rotating = useRotating(WISHES);

  // Memoised: a fresh object every render would rebuild every marker on each keystroke.
  const filter = React.useMemo(() => wish ?? (moodId ? moodFilter(moodId) : null), [wish, moodId]);
  const { items: matches, exact } = React.useMemo(() => matchVendors(vendors, filter), [vendors, filter]);
  const matchIds = React.useMemo(() => (filter ? matches.map((v) => v.id) : null), [filter, matches]);
  const counts = React.useMemo(
    () => Object.fromEntries(MOODS.map((m) => [m.id, matchVendors(vendors, moodFilter(m.id)).items.length])),
    [vendors],
  );
  const selectedMood = MOODS.find((m) => m.id === moodId);
  const visibleMoods = more ? MOODS : MOODS.slice(0, PRIMARY_MOODS);

  function pickMood(id: string) {
    setWish(null);
    setNote(null);
    setText("");
    setMoodId((cur) => (cur === id ? null : id));
  }

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const value = text.trim();
    if (!value) return;
    const parsed = parseWish(value);
    if (!parsed) {
      // Not something we can place on the map — hand it to the full-text search.
      router.push(`/vendors?q=${encodeURIComponent(value)}`);
      return;
    }
    // If the wish is exactly one mood, light that mood up in the dock too.
    const single = MOODS.find((m) => !parsed.type && parsed.tags.length === 1 && m.tags[0] === parsed.tags[0]);
    setMoodId(single?.id ?? null);
    setWish(single ? null : parsed);
    setNote(null);
  }

  React.useEffect(() => {
    if (filter && matches.length && !exact) setNote("دقیقاً همینی که گفتی نبود؛ نزدیک‌ترین‌ها رو نشونت دادیم.");
    else if (filter && !matches.length) setNote("فعلاً جایی با این حال‌وهوا ثبت نشده.");
    else setNote(null);
  }, [filter, matches.length, exact]);

  const placeholder = selectedMood && !wish ? selectedMood.example : rotating;

  return (
    <section className="relative isolate overflow-hidden bg-[#16100b] text-white" aria-label="کشف روی نقشه">
      {/* ───────── MAP ───────── */}
      <div className="relative h-[70svh] min-h-[520px] max-h-[820px]">
        <HeroMap vendors={vendors} matchIds={matchIds} dockSpace={230} />

        {/* depth: warm glow + fade into the headline band */}
        <div className="pointer-events-none absolute inset-0 z-[401] bg-[radial-gradient(60%_55%_at_50%_40%,transparent_40%,rgba(22,16,11,.55)_100%)]" />
        <div className="pointer-events-none absolute inset-x-0 bottom-0 z-[401] h-56 bg-gradient-to-t from-[#16100b] via-[#16100b]/80 to-transparent" />

        {/* ───────── DOCK + SEARCH ───────── */}
        <div className="absolute inset-x-0 bottom-5 z-[1001] px-3">
          <div className="mx-auto flex max-w-2xl flex-col items-center gap-3">
            {/* mood dock */}
            <div className="max-w-full overflow-x-auto rounded-[1.6rem] border border-white/10 bg-[#1f140c]/80 p-1.5 shadow-[0_20px_60px_rgba(0,0,0,.5)] backdrop-blur-xl no-scrollbar">
              <div className="flex items-stretch gap-1" role="radiogroup" aria-label="حال‌وهوا">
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
                        "group relative flex w-[4.6rem] shrink-0 flex-col items-center justify-center gap-1 rounded-[1.15rem] px-1.5 pb-2 pt-2.5 text-[11px] font-bold transition duration-300",
                        active
                          ? "bg-gradient-to-b from-brand-400 to-brand-600 text-white shadow-[0_8px_24px_rgba(242,98,14,.5)]"
                          : "text-white/70 hover:bg-white/[.07] hover:text-white",
                      )}
                    >
                      {active && counts[m.id] > 0 && (
                        <span className="absolute -top-1.5 left-1/2 -translate-x-1/2 rounded-full bg-white px-1.5 text-[10px] font-extrabold leading-4 text-brand-700 shadow tnum">
                          {toFaDigits(counts[m.id])}
                        </span>
                      )}
                      <span className={cn("flex size-8 items-center justify-center rounded-xl", active ? "bg-white/95" : "bg-white/[.06]")}>
                        {m.art ? (
                          <OccasionIcon name={m.art} className="size-7" />
                        ) : (
                          <Icon name={m.icon ?? "sparkles"} className={cn("size-[18px]", active ? "text-brand-600" : "text-brand-300")} />
                        )}
                      </span>
                      <span className="whitespace-nowrap">{m.label}</span>
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setMore((v) => !v)}
                  aria-expanded={more}
                  className="flex w-[4.2rem] shrink-0 flex-col items-center justify-center gap-1 rounded-[1.15rem] px-1.5 pb-2 pt-2.5 text-[11px] font-bold text-white/60 transition hover:bg-white/[.07] hover:text-white"
                >
                  <span className="flex size-8 items-center justify-center rounded-xl bg-white/[.06]">
                    <Icon name={more ? "minus" : "plus"} className="size-[18px]" />
                  </span>
                  {more ? "کمتر" : "بیشتر"}
                </button>
              </div>
            </div>

            {/* wish search — gradient brand ring, logo as the send button */}
            <form onSubmit={onSubmit} role="search" className="w-full">
              <div className="rounded-[1.7rem] bg-gradient-to-l from-brand-400 via-[#FFC59B] to-brand-600 p-[1.5px] shadow-[0_18px_50px_rgba(242,98,14,.25)]">
                <div className="flex items-center gap-2 rounded-[calc(1.7rem-1.5px)] bg-[#1f140c]/95 p-1.5 ps-5 backdrop-blur-xl">
                  <input
                    type="search"
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    placeholder={placeholder}
                    aria-label="بگو دنبال چه جور جایی هستی"
                    className="h-12 min-w-0 flex-1 bg-transparent text-[15px] text-white outline-none placeholder:text-white/40"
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
      </div>

      {/* ───────── HEADLINE + RESULTS ───────── */}
      <div className="relative">
        {/* giant faint glyph — the brand mark as a backdrop */}
        <LogoGlyph
          animate="none"
          title=""
          className="pointer-events-none absolute -top-10 left-1/2 h-[26rem] w-auto -translate-x-1/2 text-white opacity-[.025]"
        />
        <div className="container-app relative pb-14 pt-4 text-center">
          <h1 className="mx-auto max-w-3xl text-[1.9rem] font-black leading-[1.45] !text-white sm:text-5xl sm:leading-[1.35]">
            بگو چه حالی داری،
            <br />
            {/* logo lockup inside the sentence: the mark (slice lifting) + the name */}
            <span className="relative inline-flex items-baseline gap-2.5">
              <LogoGlyph animate="loop" className="h-[0.78em] w-auto translate-y-[0.06em]" title="" />
              <span className="bg-gradient-to-l from-brand-300 via-[#FFC59B] to-brand-500 bg-clip-text text-transparent">جایی‌رو</span>
            </span>{" "}
            جاش رو پیدا می‌کنه.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-8 text-white/65 sm:text-base">
            از دیت و دورهمی تا یه صبحونه‌ی آروم؛ از بین تجربه‌های واقعی آدم‌ها، جاهای مناسب رو روی نقشه‌ی تهران نشونت می‌دیم.
          </p>

          {/* results for the current mood / wish */}
          {filter && (
            <div className="mx-auto mt-8 max-w-4xl">
              <div className="mb-3 flex items-center justify-between gap-3 text-sm">
                <span className="text-white/70">
                  {matches.length > 0 ? (
                    <>
                      <b className="text-white tnum">{toFaDigits(matches.length)}</b> جا برای «{filter.label}»
                    </>
                  ) : (
                    <>برای «{filter.label}»</>
                  )}
                  {note && <span className="ms-2 text-brand-300">{note}</span>}
                </span>
                {matches.length > 0 && (
                  <Link href={browseHref(filter)} className="inline-flex shrink-0 items-center gap-1 font-bold !text-brand-300 hover:!text-brand-200">
                    همه
                    <Icon name="arrow-start" className="size-4" />
                  </Link>
                )}
              </div>
              {matches.length > 0 && (
                <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 text-right no-scrollbar sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4">
                  {matches.slice(0, 4).map((v) => {
                    const cover = vendorCover(v);
                    return (
                      <Link
                        key={v.id}
                        href={`/vendors/${v.slug}`}
                        className="group flex w-64 shrink-0 items-center gap-3 rounded-2xl border border-white/10 bg-white/[.05] p-2 transition hover:border-brand-400/50 hover:bg-white/[.09] sm:w-auto"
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
                          <span className="block truncate font-bold text-white">{v.name}</span>
                          <span className="mt-0.5 flex items-center gap-1.5 text-xs text-white/55">
                            {v.avg_rating > 0 && (
                              <span className="inline-flex items-center gap-0.5 font-bold text-white/85 tnum">
                                <Icon name="star" className="size-3 fill-warning text-warning" strokeWidth={1.4} />
                                {toFaDigits(v.avg_rating.toFixed(1))}
                              </span>
                            )}
                            {v.neighborhood && <span className="truncate">{v.neighborhood}</span>}
                          </span>
                        </span>
                      </Link>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* live community counters */}
          <dl className="mx-auto mt-10 flex max-w-md items-center justify-center divide-x divide-x-reverse divide-white/10 text-center">
            {[
              { k: "جای ثبت‌شده", v: stats.vendors },
              { k: "تجربه‌ی واقعی", v: stats.reviews },
              { k: "عضو کامیونیتی", v: stats.members },
            ].map((s) => (
              <div key={s.k} className="flex-1 px-4">
                <dd className="text-2xl font-black text-white tnum">{toFaDigits(s.v)}</dd>
                <dt className="mt-0.5 text-xs text-white/50">{s.k}</dt>
              </div>
            ))}
          </dl>
        </div>
        {/* hand-off into the warm cream page */}
        <div className="h-16 bg-gradient-to-b from-[#16100b] to-canvas" />
      </div>
    </section>
  );
}
