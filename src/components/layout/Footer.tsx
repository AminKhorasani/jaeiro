import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

const columns = [
  {
    title: "کشف کن",
    links: [
      { href: "/vendors", label: "کشف جاها" },
      { href: "/#map", label: "نقشه" },
      { href: "/collections", label: "کالکشن‌ها" },
      { href: "/events", label: "ایونت‌ها" },
    ],
  },
  {
    title: "مشارکت کن",
    links: [
      { href: "/add-vendor", label: "افزودن جا" },
      { href: "/leaderboard", label: "لیدربورد" },
      { href: "/chatbot", label: "دستیار هوشمند" },
    ],
  },
];

/**
 * Tehran skyline strip — Milad + Azadi silhouettes with a pin travelling the route.
 * Colours read the theme variables, so in dark mode it becomes a deep ember silhouette.
 */
const T = {
  far: "rgb(var(--brand-100))",
  near: "rgb(var(--brand-200))",
  line: "rgb(var(--ink-200))",
  route: "rgb(var(--brand-300))",
};
function SkylineStrip() {
  return (
    <svg viewBox="0 0 1200 90" preserveAspectRatio="xMidYMax slice" className="block h-16 w-full sm:h-20" aria-hidden>
      <g fill={T.far}>
        <path d="M0 90V70h40V54h28v16h22V40h30v30h40V58h26v12h50V46h24v24h36V62h40v8h60V50h22v20h44V56h30v14h40V44h34v26h50V60h28v10h46V52h26v18h42V36h36v34h40V58h30v12h44V48h28v22h40V60h36v10h50V54h24v16h40V42h30v28h46V62h40v28Z" />
      </g>
      {/* Milad */}
      <g fill={T.near}>
        <rect x="878.6" y="2" width="2.8" height="22" rx="1.4" />
        <path d="M873 90h14l-3.5-62h-7Z" />
        <ellipse cx="880" cy="30" rx="17" ry="6.5" />
        <ellipse cx="880" cy="22" rx="10" ry="4.5" />
      </g>
      {/* Azadi */}
      <path fill={T.near} fillRule="evenodd" d="M300 90c7-20 12-41 17-64l2-9h8l2 9c5 23 10 44 17 64Zm13 0c2-17 5-31 10-41 5 10 8 24 10 41Z" />
      <rect x="315" y="13" width="16" height="6" rx="2" fill={T.near} />
      <path d="M0 86h1200" stroke={T.line} strokeWidth="2" />
      <path className="anim-dash-loop" d="M0 80h1200" stroke={T.route} strokeWidth="2.4" strokeLinecap="round" fill="none" />
    </svg>
  );
}

export function Footer() {
  return (
    <footer className="mt-20 bg-surface-warm">
      <div className="bg-canvas">
        <SkylineStrip />
      </div>
      <div className="border-t border-ink-200/70">
        <div className="container-app grid gap-8 py-10 sm:grid-cols-[1.4fr_1fr_1fr]">
          <div className="space-y-3">
            <Logo size={40} textClassName="text-lg" />
            <p className="max-w-xs text-sm leading-7 text-ink-500">
              کامیونیتیِ تجربه‌های غذایی تهران. ببین بقیه کجا می‌رن، تجربه‌ت رو ثبت کن و جای بعدی‌ت رو پیدا کن.
            </p>
          </div>
          {columns.map((col) => (
            <div key={col.title}>
              <h3 className="mb-3 text-sm font-bold text-ink-800">{col.title}</h3>
              <ul className="space-y-2">
                {col.links.map((l) => (
                  <li key={l.href}>
                    <Link href={l.href} className="text-sm text-ink-500 transition hover:text-brand-600">
                      {l.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
        <div className="border-t border-ink-200/60">
          <p className="container-app py-4 text-center text-xs text-ink-400">
            ساخته‌شده با <span className="inline-block text-brand-500 anim-bob">♥</span> برای تهران — نسخه‌ی MVP
          </p>
        </div>
      </div>
    </footer>
  );
}
