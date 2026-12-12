import { C } from "@/components/illustrations/palette";
import { experienceTypeShort } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";

/**
 * "What is this place good for?" — the product's core idea, made visible.
 *
 * Jaeiro organises places by the situation people went for (date, football, breakfast…),
 * not only by cuisine. This card shows that for one vendor as a pizza chart — the brand's
 * own slice motif — with one slice per situation, sized by its share of approved reviews,
 * next to the averaged sub-ratings. It always states its sample size, so one review is
 * never dressed up as a trend.
 */

type Summary = {
  total: number;
  types: { type: string; count: number }[];
  ratings: { food: number | null; value: number | null; atmosphere: number | null; service: number | null };
};

const SLICE_COLORS = [C.brand500, C.accent, C.warning, C.leaf, C.brand300, C.ink400];
const MAX_SLICES = 5;

const CX = 60;
const CY = 60;
const R = 46;
const polar = (deg: number, r = R) => {
  const a = ((deg - 90) * Math.PI) / 180;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)] as const;
};
const n = (v: number) => v.toFixed(2);

const RATING_ROWS: { key: keyof Summary["ratings"]; label: string }[] = [
  { key: "food", label: "کیفیت غذا" },
  { key: "value", label: "ارزش خرید" },
  { key: "atmosphere", label: "فضا" },
  { key: "service", label: "برخورد" },
];

export function ExperienceGlance({ summary }: { summary: Summary }) {
  if (summary.total === 0) return null;

  // Top situations, the long tail folded into one "others" slice.
  const head = summary.types.slice(0, MAX_SLICES);
  const tailCount = summary.types.slice(MAX_SLICES).reduce((s, t) => s + t.count, 0);
  const slices = [
    ...head.map((t) => ({ label: experienceTypeShort[t.type] ?? t.type, count: t.count })),
    ...(tailCount > 0 ? [{ label: "بقیه", count: tailCount }] : []),
  ].map((s, i) => ({ ...s, share: s.count / summary.total, color: SLICE_COLORS[i % SLICE_COLORS.length] }));

  let angle = 0;
  const shapes = slices.map((s, i) => {
    const start = angle;
    const sweep = s.share * 360;
    angle += sweep;
    if (slices.length === 1) return { ...s, d: null as string | null, dx: 0, dy: 0 };
    const [x0, y0] = polar(start);
    const [x1, y1] = polar(start + sweep);
    const d = `M${CX} ${CY} L${n(x0)} ${n(y0)} A${R} ${R} 0 ${sweep > 180 ? 1 : 0} 1 ${n(x1)} ${n(y1)} Z`;
    // the biggest slice is lifted out, like the slice in the logo
    const [mx, my] = i === 0 ? polar(start + sweep / 2, 6) : [CX, CY];
    return { ...s, d, dx: mx - CX, dy: my - CY };
  });

  const ratings = RATING_ROWS.map((r) => ({ ...r, value: summary.ratings[r.key] })).filter(
    (r): r is typeof r & { value: number } => r.value != null,
  );

  return (
    <section className="card overflow-hidden p-5 sm:p-6" aria-labelledby="glance-title">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
        <h2 id="glance-title" className="text-lg font-extrabold text-ink-900">
          این‌جا برای چی خوبه؟
        </h2>
        <p className="text-xs text-ink-400">بر اساس {toFaDigits(summary.total)} تجربه‌ی تأییدشده</p>
      </div>

      <div className={ratings.length > 0 ? "grid items-center gap-6 sm:grid-cols-2" : ""}>
        {/* pizza chart: why people come */}
        <div className="flex items-center gap-5">
          <svg viewBox="0 0 120 120" className="size-32 shrink-0 overflow-visible sm:size-36" role="img" aria-label="سهم هر موقعیت از تجربه‌ها">
            <ellipse cx="60" cy="112" rx="38" ry="4" fill={C.ink900} opacity=".07" />
            <circle cx={CX} cy={CY + 2} r={R + 7} fill={C.border} />
            <circle cx={CX} cy={CY} r={R + 7} fill={C.surfaceWarm} stroke={C.border} />
            {shapes.map((s, i) => (
              <g key={s.label} transform={`translate(${n(s.dx)} ${n(s.dy)})`}>
                {s.d ? (
                  <path
                    className="anim-pop"
                    style={{ animationDelay: `${0.12 * i}s` }}
                    d={s.d}
                    fill={s.color}
                    stroke="#fff"
                    strokeWidth="2"
                    strokeLinejoin="round"
                  />
                ) : (
                  <circle className="anim-pop" cx={CX} cy={CY} r={R} fill={s.color} stroke="#fff" strokeWidth="2" />
                )}
              </g>
            ))}
            <circle cx={CX} cy={CY} r="3" fill="#fff" opacity=".9" />
          </svg>

          <ul className="min-w-0 max-w-[10.5rem] flex-1 space-y-1.5">
            {slices.map((s) => (
              <li key={s.label} className="flex items-center gap-2 text-sm">
                <span className="size-2.5 shrink-0 rounded-full" style={{ background: s.color }} />
                <span className="truncate font-semibold text-ink-800">{s.label}</span>
                <span className="ms-auto shrink-0 text-ink-500 tnum">{toFaDigits(Math.round(s.share * 100))}٪</span>
              </li>
            ))}
          </ul>
        </div>

        {/* sub-ratings */}
        {ratings.length > 0 && (
          <dl className="space-y-3">
            {ratings.map((r, i) => (
              <div key={r.key} className="grid grid-cols-[5.5rem_1fr_2rem] items-center gap-3 text-sm">
                <dt className="text-ink-600">{r.label}</dt>
                <dd className="h-2.5 overflow-hidden rounded-full bg-ink-100">
                  <div
                    className="bar-grow h-full rounded-full bg-gradient-to-l from-brand-400 to-brand-500"
                    style={{ width: `${(r.value / 5) * 100}%`, animationDelay: `${0.1 * i}s` }}
                  />
                </dd>
                <dd className="text-end font-bold text-ink-800 tnum">{toFaDigits(r.value.toFixed(1))}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </section>
  );
}
