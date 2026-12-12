import { cn } from "@/lib/cn";
import { C } from "./palette";

/**
 * Small animated "spot" illustrations for empty states, 404, onboarding cards, etc.
 * One 160×140 artboard each, brand palette only, CSS motion (reduced-motion safe).
 * Animated parts always live inside a positioned <g> (see HeroScene note).
 */
export type SpotName =
  | "plate"
  | "search"
  | "ticket"
  | "trophy"
  | "lost"
  | "chat"
  | "bookmark"
  | "review"
  | "collection"
  | "store"
  | "discover"
  | "community";

function Backdrop() {
  return (
    <>
      <ellipse cx="80" cy="126" rx="52" ry="7" fill={C.ink900} opacity=".06" />
      <circle cx="80" cy="66" r="54" fill={C.brand50} />
    </>
  );
}

function Spark({ x, y, s = 1, d = "", color = C.warning }: { x: number; y: number; s?: number; d?: string; color?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path className={cn("anim-twinkle", d)} d="M0-7C.8-2.3 2.3-.8 7 0 2.3.8.8 2.3 0 7-.8 2.3-2.3.8-7 0-2.3-.8-.8-2.3 0-7Z" fill={color} />
    </g>
  );
}

const art: Record<SpotName, React.ReactNode> = {
  /* Empty plate with fork & knife gently rocking — "nothing here yet" */
  plate: (
    <>
      <Backdrop />
      <ellipse cx="80" cy="84" rx="40" ry="14" fill={C.border} />
      <ellipse cx="80" cy="80" rx="40" ry="14" fill="#fff" stroke={C.border} />
      <ellipse cx="80" cy="80" rx="26" ry="8.5" fill={C.surfaceWarm} stroke={C.muted} />
      <g transform="translate(30 70)">
        <g className="anim-sway">
          <path d="M0-30v26M-4-30v10a4 4 0 0 0 8 0v-10M0-4v34" stroke={C.ink400} strokeWidth="3" strokeLinecap="round" fill="none" />
        </g>
      </g>
      <g transform="translate(130 70)">
        <g className="anim-sway delay-2">
          <path d="M0 30V-6c0-12 6-22 6-22v24H0" stroke={C.ink400} strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        </g>
      </g>
      <g stroke={C.ink300} strokeWidth="2.4" strokeLinecap="round" fill="none">
        <g transform="translate(72 62)"><path className="anim-steam" d="M0 0c-3-4 3-6 0-10" /></g>
        <g transform="translate(88 62)"><path className="anim-steam delay-3" d="M0 0c-3-4 3-6 0-10" /></g>
      </g>
      <Spark x={118} y={28} />
    </>
  ),

  /* Magnifier sweeping over a mini map — search / no results */
  search: (
    <>
      <Backdrop />
      <rect x="34" y="36" width="92" height="66" rx="12" fill="#fff" stroke={C.border} />
      <path d="M34 70c20-8 30 10 50 0s28-8 42-2" stroke={C.brand100} strokeWidth="8" fill="none" />
      <path d="M62 36v66M98 36v66" stroke={C.muted} strokeWidth="2" />
      <g transform="translate(56 64)"><path d="M0 0c-3-5-7-8-7-12a7 7 0 0 1 14 0c0 4-4 7-7 12Z" fill={C.accent} /></g>
      <g transform="translate(104 86)"><path d="M0 0c-3-5-7-8-7-12a7 7 0 0 1 14 0c0 4-4 7-7 12Z" fill={C.leaf} /></g>
      <g transform="translate(86 66)">
        <g className="anim-wave">
          <circle r="17" fill="#fff" fillOpacity=".55" stroke={C.brand500} strokeWidth="5" />
          <path d="M12 12l14 14" stroke={C.brand500} strokeWidth="7" strokeLinecap="round" />
        </g>
      </g>
      <Spark x={30} y={30} d="delay-2" />
    </>
  ),

  /* Ticket bobbing with confetti — events */
  ticket: (
    <>
      <Backdrop />
      <g transform="translate(80 70) rotate(-8)">
        <g className="anim-bob">
          <path d="M-46-24h92v14a10 10 0 0 0 0 20v14h-92v-14a10 10 0 0 0 0-20Z" fill={C.brand500} />
          <path d="M18-22v44" stroke="#fff" strokeWidth="2.4" strokeDasharray="3 4" opacity=".8" />
          <rect x="-34" y="-11" width="40" height="7" rx="3.5" fill="#fff" opacity=".9" />
          <rect x="-34" y="2" width="26" height="6" rx="3" fill="#fff" opacity=".6" />
          <circle cx="32" cy="0" r="7" fill="#fff" opacity=".9" />
        </g>
      </g>
      <g>
        <rect className="anim-twinkle" x="30" y="24" width="6" height="6" rx="1.5" fill={C.warning} />
        <rect className="anim-twinkle delay-2" x="122" y="30" width="6" height="6" rx="1.5" fill={C.leaf} transform="rotate(20 125 33)" />
        <circle className="anim-twinkle delay-4" cx="128" cy="104" r="3.5" fill={C.accent} />
        <circle className="anim-twinkle delay-3" cx="34" cy="104" r="3" fill={C.brand400} />
      </g>
    </>
  ),

  /* Trophy with a shine — leaderboard */
  trophy: (
    <>
      <Backdrop />
      <g transform="translate(80 70)">
        <g className="anim-float">
          <path d="M-24-34h48v20a24 24 0 0 1-48 0Z" fill={C.warning} />
          <path d="M-24-28h-10a12 12 0 0 0 14 16M24-28h10a12 12 0 0 1-14 16" stroke={C.warning} strokeWidth="5" fill="none" strokeLinecap="round" />
          <rect x="-5" y="8" width="10" height="14" fill={C.brand600} />
          <rect x="-18" y="22" width="36" height="10" rx="3" fill={C.brand700} />
          <path d="M-12-28v14" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity=".6" />
          <path d="m0-26 3 6 6.5 1-4.7 4.5 1.1 6.4L0-11.2l-5.9 3.1 1.1-6.4L-9.5-19l6.5-1Z" fill="#fff" />
        </g>
      </g>
      <Spark x={36} y={36} />
      <Spark x={126} y={44} s={0.8} d="delay-2" color={C.brand400} />
      <Spark x={120} y={100} s={0.7} d="delay-4" />
    </>
  ),

  /* Lost pin circling a dotted loop — 404 */
  lost: (
    <>
      <Backdrop />
      <ellipse cx="80" cy="96" rx="44" ry="12" fill="none" stroke={C.brand300} strokeWidth="2.6" className="anim-dash-loop" />
      <g transform="translate(80 92)">
        <g className="anim-bob">
          <path d="M0 0C-7-13-22-23-22-40a22 22 0 1 1 44 0C22-23 7-13 0 0Z" fill={C.brand500} />
          <circle cx="0" cy="-40" r="14" fill="#fff" />
          <text x="0" y="-33" textAnchor="middle" fontSize="20" fontWeight="900" fill={C.brand500} fontFamily="Vazirmatn, Tahoma, sans-serif">؟</text>
        </g>
      </g>
      <Spark x={34} y={40} />
      <Spark x={128} y={34} s={0.8} d="delay-3" color={C.accent} />
    </>
  ),

  /* Chat bubble typing — assistant */
  chat: (
    <>
      <Backdrop />
      <g transform="translate(74 62)">
        <g className="anim-float">
          <path d="M-40-26h80a12 12 0 0 1 12 12v30a12 12 0 0 1-12 12H-14l-16 14v-14h-10a12 12 0 0 1-12-12v-30a12 12 0 0 1 12-12Z" fill={C.brand500} />
          <g fill="#fff">
            <g transform="translate(-18 1)"><circle className="anim-twinkle" r="5" /></g>
            <g transform="translate(0 1)"><circle className="anim-twinkle delay-1" r="5" /></g>
            <g transform="translate(18 1)"><circle className="anim-twinkle delay-2" r="5" /></g>
          </g>
        </g>
      </g>
      <g transform="translate(118 98)">
        <g className="anim-float delay-3">
          <rect x="-16" y="-12" width="32" height="24" rx="10" fill="#fff" stroke={C.border} />
          <path d="m-5 0 3.5 3.5L6-4" stroke={C.leaf} strokeWidth="2.6" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        </g>
      </g>
      <Spark x={30} y={30} />
    </>
  ),

  /* Bookmark with a heart pop — saved */
  bookmark: (
    <>
      <Backdrop />
      <g transform="translate(80 66)">
        <g className="anim-float">
          <path d="M-26-40h52a6 6 0 0 1 6 6v74L0 22l-32 18v-74a6 6 0 0 1 6-6Z" fill={C.brand500} />
          <g transform="translate(0 -12)">
            <path className="anim-pop" d="M0 14S-16 5-16-6a8 8 0 0 1 16-3 8 8 0 0 1 16 3C16 5 0 14 0 14Z" fill="#fff" />
          </g>
        </g>
      </g>
      <Spark x={36} y={42} />
      <Spark x={124} y={96} s={0.8} d="delay-2" color={C.accent} />
    </>
  ),

  /* Notepad with a pen writing a line — reviews */
  review: (
    <>
      <Backdrop />
      <rect x="44" y="26" width="64" height="84" rx="10" fill="#fff" stroke={C.border} />
      <g stroke={C.muted} strokeWidth="5" strokeLinecap="round">
        <path d="M56 46h40M56 60h32" />
      </g>
      <path d="M56 74h40" stroke={C.brand300} strokeWidth="5" strokeLinecap="round" className="anim-draw" style={{ ["--len" as string]: 40 }} />
      <g fill={C.warning}>
        <path d="m60 88 2 4 4.4.6-3.2 3.1.8 4.4L60 98l-4 2.1.8-4.4-3.2-3.1 4.4-.6Z" />
        <path d="m76 88 2 4 4.4.6-3.2 3.1.8 4.4L76 98l-4 2.1.8-4.4-3.2-3.1 4.4-.6Z" />
        <path d="m92 88 2 4 4.4.6-3.2 3.1.8 4.4L92 98l-4 2.1.8-4.4-3.2-3.1 4.4-.6Z" />
      </g>
      <g transform="translate(112 66) rotate(30)">
        <g className="anim-wiggle">
          <rect x="-5" y="-30" width="10" height="44" rx="3" fill={C.accent} />
          <path d="M-5 14h10L0 24Z" fill={C.ink500} />
        </g>
      </g>
    </>
  ),

  /* Stacked collection cards fanning — collections */
  collection: (
    <>
      <Backdrop />
      <g transform="translate(80 72)">
        <g className="anim-sway"><rect x="-30" y="-38" width="60" height="72" rx="10" fill={C.brand200} transform="rotate(-12)" /></g>
      </g>
      <g transform="translate(80 72)">
        <g className="anim-sway delay-2"><rect x="-30" y="-38" width="60" height="72" rx="10" fill={C.accent} transform="rotate(8)" /></g>
      </g>
      <g transform="translate(80 70)">
        <rect x="-30" y="-38" width="60" height="72" rx="10" fill="#fff" stroke={C.border} />
        <rect x="-22" y="-30" width="44" height="30" rx="6" fill={C.brand100} />
        <path d="M-6-20c-3 5 0 8 6 8s9-3 6-8" fill={C.brand500} />
        <rect x="-22" y="8" width="36" height="6" rx="3" fill={C.muted} />
        <rect x="-22" y="19" width="24" height="5" rx="2.5" fill={C.muted} />
      </g>
      <Spark x={128} y={30} />
    </>
  ),

  /* Little storefront with awning — add a place */
  store: (
    <>
      <Backdrop />
      <rect x="42" y="56" width="76" height="54" rx="6" fill="#fff" stroke={C.border} />
      <path d="M38 40h84l6 18H32Z" fill={C.brand500} />
      <path d="M32 58q6.7 10 13.3 0t13.3 0 13.4 0 13.3 0 13.4 0 13.3 0 13.3 0" fill={C.brand500} />
      <path d="M50 40l-4 18M66 40l-2 18M80 40v18M94 40l2 18M110 40l4 18" stroke="#fff" strokeWidth="2.2" opacity=".55" />
      <rect x="54" y="74" width="22" height="36" rx="3" fill={C.brand100} />
      <rect x="86" y="74" width="22" height="18" rx="3" fill={C.brand50} stroke={C.border} />
      <g transform="translate(122 34)">
        <g className="anim-pop delay-2">
          <circle r="13" fill={C.leaf} />
          <path d="M0-6v12M-6 0h12" stroke="#fff" strokeWidth="3" strokeLinecap="round" />
        </g>
      </g>
    </>
  ),

  /* Compass needle seeking — discover */
  discover: (
    <>
      <Backdrop />
      <circle cx="80" cy="68" r="38" fill="#fff" stroke={C.border} strokeWidth="2" />
      <circle cx="80" cy="68" r="30" fill="none" stroke={C.muted} strokeWidth="2" strokeDasharray="2 5" />
      <g transform="translate(80 68)">
        <g className="anim-sway">
          <path d="M0-26 7 0H-7Z" fill={C.brand500} />
          <path d="M0 26 7 0H-7Z" fill={C.ink300} />
          <circle r="4" fill="#fff" stroke={C.ink500} strokeWidth="2" />
        </g>
      </g>
      <Spark x={126} y={32} />
      <Spark x={34} y={98} s={0.8} d="delay-2" color={C.accent} />
    </>
  ),

  /* Three heads + hearts — community */
  community: (
    <>
      <Backdrop />
      <g transform="translate(52 82)"><circle cy="-14" r="11" fill={C.brand200} /><path d="M-17 14a17 17 0 0 1 34 0Z" fill={C.brand200} /></g>
      <g transform="translate(108 82)"><circle cy="-14" r="11" fill={C.accent} opacity=".75" /><path d="M-17 14a17 17 0 0 1 34 0Z" fill={C.accent} opacity=".75" /></g>
      <g transform="translate(80 88)"><circle cy="-18" r="13" fill={C.brand500} /><path d="M-20 14a20 20 0 0 1 40 0Z" fill={C.brand500} /></g>
      <g transform="translate(80 34)">
        <g className="anim-float">
          <path d="M0 9S-11 3-11-4a5.5 5.5 0 0 1 11-2 5.5 5.5 0 0 1 11 2C11 3 0 9 0 9Z" fill={C.danger} />
        </g>
      </g>
      <Spark x={36} y={40} d="delay-2" />
      <Spark x={126} y={44} s={0.8} d="delay-4" />
    </>
  ),
};

export function Spot({ name, className, title }: { name: SpotName; className?: string; title?: string }) {
  return (
    <svg
      viewBox="0 0 160 140"
      className={cn("h-auto w-40", className)}
      role={title ? "img" : undefined}
      aria-label={title}
      aria-hidden={title ? undefined : true}
    >
      {art[name]}
    </svg>
  );
}
