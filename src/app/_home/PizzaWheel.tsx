"use client";
import * as React from "react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { C } from "@/components/illustrations/palette";
import type { VendorCardData } from "@/components/cards/VendorCard";
import { vendorCover } from "@/lib/art";
import { vendorTypeLabels, priceRangeLabels } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

/**
 * "Can't decide?" — the pizza wheel.
 *
 * The logo is a «ج» with a pizza slice lifted out of it. This turns that mark into a
 * small ritual: spin the pizza, one slice lifts out under the pointer, and Jaeiro hands
 * you one real place from the catalogue. The pick is random among the places that match
 * the chosen filter; the wheel is the theatre around it.
 */

const CX = 160;
const CY = 180;
const R = 132;
const SLICES = 8;
const STEP = 360 / SLICES;
const SPIN_MS = 3400;

const rad = (deg: number) => (deg * Math.PI) / 180;
const pt = (r: number, deg: number) => [CX + r * Math.cos(rad(deg)), CY + r * Math.sin(rad(deg))] as const;
const f = (n: number) => n.toFixed(2);

const [EX, EY] = pt(R, STEP);
const WEDGE = `M${CX} ${CY} L${CX + R} ${CY} A${R} ${R} 0 0 1 ${f(EX)} ${f(EY)} Z`;
const arc = (r: number) => {
  const [x, y] = pt(r, STEP);
  return `M${CX + r} ${CY} A${r} ${r} 0 0 1 ${f(x)} ${f(y)}`;
};
/** How far the winning slice travels out along its own bisector. */
const LIFT = pt(16, STEP / 2).map((v, i) => v - (i === 0 ? CX : CY));

function Pepperoni({ r, a }: { r: number; a: number }) {
  const [x, y] = pt(r, a);
  return (
    <>
      <circle cx={x} cy={y} r="9" fill={C.danger} />
      <circle cx={x - 2.5} cy={y - 2.5} r="2.4" fill="#fff" opacity=".3" />
    </>
  );
}
function Olive({ r, a }: { r: number; a: number }) {
  const [x, y] = pt(r, a);
  return <circle cx={x} cy={y} r="5" fill="none" stroke={C.ink900} strokeWidth="3.2" />;
}
function Basil({ r, a }: { r: number; a: number }) {
  const [x, y] = pt(r, a);
  return <path d={`M${f(x - 8)} ${f(y)}q8-9 16 0q-8 9-16 0Z`} fill={C.leaf} transform={`rotate(${a * 3} ${f(x)} ${f(y)})`} />;
}

const TOPPINGS = [
  <><Pepperoni r={80} a={22} /><Olive r={108} a={11} /><Basil r={104} a={34} /></>,
  <><Pepperoni r={104} a={13} /><Pepperoni r={98} a={34} /><Olive r={58} a={22} /></>,
  <><Pepperoni r={72} a={15} /><Basil r={82} a={33} /><Olive r={108} a={24} /></>,
];

type TypeFilter = "all" | string;

export function PizzaWheel({ vendors }: { vendors: VendorCardData[] }) {
  const [filter, setFilter] = React.useState<TypeFilter>("all");
  const [rot, setRot] = React.useState(0);
  const [spinning, setSpinning] = React.useState(false);
  const [landed, setLanded] = React.useState<number | null>(null);
  const [pick, setPick] = React.useState<VendorCardData | null>(null);
  const pending = React.useRef<{ vendor: VendorCardData; slice: number } | null>(null);
  const timer = React.useRef<number>(0);

  const types = React.useMemo(() => Array.from(new Set(vendors.map((v) => v.vendor_type))), [vendors]);
  const pool = React.useMemo(
    () => (filter === "all" ? vendors : vendors.filter((v) => v.vendor_type === filter)),
    [vendors, filter],
  );

  const finish = React.useCallback(() => {
    window.clearTimeout(timer.current);
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    setSpinning(false);
    setLanded(p.slice);
    setPick(p.vendor);
  }, []);

  React.useEffect(() => () => window.clearTimeout(timer.current), []);

  function spin() {
    if (spinning || pool.length === 0) return;
    // never hand back the place that is already on screen
    const candidates = pick && pool.length > 1 ? pool.filter((v) => v.slug !== pick.slug) : pool;
    const vendor = candidates[Math.floor(Math.random() * candidates.length)];
    const slice = Math.floor(Math.random() * SLICES);
    // bring that slice's centre under the pointer (straight up = 270°), after 4+ full turns
    const base = 270 - (slice * STEP + STEP / 2);
    const min = rot + 360 * 4;
    const target = min + ((((base - min) % 360) + 360) % 360);

    pending.current = { vendor, slice };
    setLanded(null);
    setRot(target);

    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      finish();
      return;
    }
    setSpinning(true);
    // transitionend is the real signal; the timer only covers a tab that was backgrounded
    timer.current = window.setTimeout(finish, SPIN_MS + 400);
  }

  const cover = pick ? vendorCover(pick) : null;
  const rating = pick ? Number(pick.avg_rating ?? 0) : 0;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-ink-200/70 bg-surface shadow-card">
      <div className="bg-dots pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(to_right,black,transparent_60%)]" />
      <div className="relative grid items-center gap-6 p-6 sm:p-8 md:grid-cols-[1fr_auto] md:gap-10">
        {/* copy, filter, result */}
        <div className="order-2 min-w-0 md:order-1">
          <h2 className="text-xl font-black text-ink-900 sm:text-2xl">نمی‌تونی تصمیم بگیری؟</h2>
          <p className="mt-1.5 text-sm leading-7 text-ink-500">
            گردونه رو بچرخون؛ یه برش بیرون میاد و جایی‌رو یه جای واقعی از تهران برات انتخاب می‌کنه.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-2" role="group" aria-label="چی هوس کردی؟">
            {(["all", ...types] as TypeFilter[]).map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={filter === t}
                disabled={spinning}
                onClick={() => setFilter(t)}
                className={cn(
                  "chip disabled:opacity-60",
                  filter === t
                    ? "border-brand-500 bg-brand-50 text-brand-700"
                    : "border-ink-200 bg-surface text-ink-600 hover:border-ink-300",
                )}
              >
                {t === "all" ? "هر چی" : (vendorTypeLabels[t] ?? t)}
              </button>
            ))}
          </div>

          <div className="mt-5 min-h-[7.5rem]" aria-live="polite">
            {pick && cover && !spinning ? (
              <div key={pick.slug} className="flex animate-fade-up items-center gap-3 rounded-2xl border border-brand-200/70 bg-brand-50/50 p-2.5">
                <div className={cn("size-24 shrink-0 overflow-hidden rounded-xl", cover.tint)}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={cover.src} alt="" className="size-full object-cover" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-bold text-brand-600">پیشنهاد جایی‌رو</p>
                  <h3 className="truncate text-lg font-extrabold text-ink-900">{pick.name}</h3>
                  <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-sm text-ink-500">
                    <span>{vendorTypeLabels[pick.vendor_type] ?? pick.vendor_type}</span>
                    {pick.neighborhood && <span>· {pick.neighborhood}</span>}
                    {pick.price_range ? <span>· {priceRangeLabels[pick.price_range]}</span> : null}
                    {rating > 0 && (
                      <span className="inline-flex items-center gap-0.5 font-bold text-ink-800 tnum">
                        <Icon name="star" className="size-3.5 fill-warning text-warning" strokeWidth={1.4} />
                        {toFaDigits(rating.toFixed(1))}
                      </span>
                    )}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex h-[7.5rem] items-center justify-center rounded-2xl border border-dashed border-ink-200 bg-surface-warm/60 px-4 text-center text-sm text-ink-400">
                {spinning ? (
                  <span className="inline-flex items-center gap-2 font-semibold text-brand-600">
                    داریم برات انتخاب می‌کنیم
                    <span className="inline-flex gap-1" aria-hidden>
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                      <span className="typing-dot" />
                    </span>
                  </span>
                ) : pool.length === 0 ? (
                  "از این نوع هنوز جایی ثبت نشده."
                ) : (
                  "جای پیشنهادی این‌جا ظاهر می‌شه."
                )}
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button type="button" onClick={spin} disabled={spinning || pool.length === 0} className={buttonClasses("primary", "lg")}>
              <Icon name="shuffle" className={cn("size-5", spinning && "animate-spin")} />
              {pick ? "یکی دیگه" : "بچرخون"}
            </button>
            {pick && !spinning && (
              <Link href={`/vendors/${pick.slug}`} className={buttonClasses("outline", "lg")}>
                بزن بریم
                <Icon name="arrow-start" className="size-4" />
              </Link>
            )}
          </div>
        </div>

        {/* the wheel */}
        <button
          type="button"
          onClick={spin}
          disabled={spinning || pool.length === 0}
          aria-label="چرخوندن گردونه"
          className="group order-1 mx-auto block w-56 rounded-full outline-none transition active:scale-[0.98] sm:w-64 md:order-2 md:w-72"
        >
          <svg viewBox="0 0 320 340" className="h-auto w-full overflow-visible" aria-hidden>
            <ellipse cx={CX} cy="326" rx="110" ry="9" fill={C.ink900} opacity=".08" />
            {/* serving board */}
            <circle cx={CX} cy={CY + 4} r={R + 16} fill={C.border} />
            <circle cx={CX} cy={CY} r={R + 16} fill={C.surfaceWarm} stroke={C.border} strokeWidth="2" />

            <g
              style={{
                transform: `rotate(${rot}deg)`,
                transformOrigin: `${CX}px ${CY}px`,
                transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(.12,.72,.1,1)` : "none",
              }}
              onTransitionEnd={(e) => {
                if (e.propertyName === "transform" && e.target === e.currentTarget) finish();
              }}
            >
              {Array.from({ length: SLICES }, (_, i) => (
                <g key={i} transform={`rotate(${i * STEP} ${CX} ${CY})`}>
                  <g
                    style={{
                      transform: landed === i ? `translate(${f(LIFT[0])}px, ${f(LIFT[1])}px)` : "none",
                      transition: "transform .5s cubic-bezier(.3,1.6,.4,1)",
                    }}
                  >
                    <path d={WEDGE} fill="#FFD36B" stroke="#fff" strokeWidth="2.5" strokeLinejoin="round" />
                    <path d={arc(R - 15)} fill="none" stroke={C.danger} strokeWidth="2.5" opacity=".65" />
                    <path d={arc(R - 6)} fill="none" stroke={C.warning} strokeWidth="12" />
                    {TOPPINGS[i % TOPPINGS.length]}
                  </g>
                </g>
              ))}
            </g>

            {/* pointer */}
            <g transform={`translate(${CX} 14)`}>
              <g className={cn(!spinning && landed === null && "anim-bob")}>
                <path d="M0 40C-8 26-18 18-18 6a18 18 0 1 1 36 0C18 18 8 26 0 40Z" fill={C.brand500} stroke="#fff" strokeWidth="3" />
                <circle cx="0" cy="5" r="6.5" fill="#fff" />
              </g>
            </g>
          </svg>
        </button>
      </div>
    </div>
  );
}
