import { cn } from "@/lib/cn";
import { C } from "./palette";

/**
 * Bespoke occasion icons — Jaeiro's own, instead of platform emoji (which look different
 * on every device and can't move). Each one comes alive while its parent `.group` is
 * hovered or focused (`.ha-*` classes in globals.css); at rest they are still.
 * 48×48 artboard, brand palette only.
 */
export type OccasionName = "date" | "football" | "gathering" | "mafia" | "breakfast" | "budget";

const HEART = "M0 9S-11 3-11-4a5.5 5.5 0 0 1 11-2 5.5 5.5 0 0 1 11 2C11 3 0 9 0 9Z";
/** Persian tea glass (estekan), 16 wide × 26 tall, origin at its top-centre. */
const GLASS = "M-8 0h16c0 8-4 9-4 14s4 6 4 12h-16c0-6 4-7 4-12s-4-6-4-14Z";
const TEA = "M-6.6 6h13.2c-.8 4-2.8 5-2.8 8s2.6 5 3 10h-13.6c.4-5 3-7 3-10s-2-4-2.8-8Z";

const art: Record<OccasionName, React.ReactNode> = {
  /* two hearts, the small one beats off-beat */
  date: (
    <>
      <g transform="translate(21 27) scale(1.55)">
        <path className="ha ha-beat" d={HEART} fill={C.danger} />
      </g>
      <g transform="translate(35 14) scale(.85) rotate(14)">
        <path className="ha ha-beat" style={{ animationDelay: ".18s" }} d={HEART} fill={C.brand300} />
      </g>
    </>
  ),

  /* a ball that bounces and rolls over its shadow */
  football: (
    <>
      <ellipse cx="24" cy="42" rx="11" ry="2.4" fill={C.ink900} opacity=".12" />
      <g className="ha ha-bounce">
        <g transform="translate(24 24)">
          <g className="ha ha-roll">
            <circle r="14" fill="#fff" stroke={C.ink900} strokeWidth="2" />
            <path d="M0-5.5 5.2-1.7 3.2 4.5h-6.4l-2-6.2Z" fill={C.ink900} />
            <path d="M0-5.5V-13M5.2-1.7l7.1-2.3M3.2 4.5l4.4 6M-3.2 4.5l-4.4 6M-5.2-1.7l-7.1-2.3" stroke={C.ink900} strokeWidth="1.8" strokeLinecap="round" />
          </g>
        </g>
      </g>
    </>
  ),

  /* two tea glasses clinking — a Tehran get-together */
  gathering: (
    <>
      <path className="ha-show" d="M24 3v5M17.5 5l2 4M30.5 5l-2 4" stroke={C.warning} strokeWidth="2" strokeLinecap="round" />
      <g transform="translate(14 13)">
        <g className="ha ha-clink-a" style={{ transformOrigin: "50% 100%" }}>
          <path d={GLASS} fill="#fff" stroke={C.ink300} strokeWidth="1.6" />
          <path d={TEA} fill={C.brand700} />
        </g>
      </g>
      <g transform="translate(34 13)">
        <g className="ha ha-clink-b" style={{ transformOrigin: "50% 100%" }}>
          <path d={GLASS} fill="#fff" stroke={C.ink300} strokeWidth="1.6" />
          <path d={TEA} fill={C.accent} />
        </g>
      </g>
      <ellipse cx="14" cy="41" rx="10" ry="2" fill={C.border} />
      <ellipse cx="34" cy="41" rx="10" ry="2" fill={C.border} />
    </>
  ),

  /* fedora over a pair of watching eyes */
  mafia: (
    <>
      <rect x="9" y="26" width="30" height="13" rx="6.5" fill={C.ink900} />
      <g fill="#fff">
        <ellipse className="ha anim-blink" cx="18" cy="32.5" rx="3.2" ry="3.2" />
        <ellipse className="ha anim-blink" cx="30" cy="32.5" rx="3.2" ry="3.2" />
      </g>
      <g fill={C.ink900}>
        <circle cx="18.8" cy="32.5" r="1.4" />
        <circle cx="30.8" cy="32.5" r="1.4" />
      </g>
      <g className="ha ha-peek" style={{ transformOrigin: "50% 100%" }}>
        <path d="M13 22c0-13 6-15 11-12 5-3 11-1 11 12Z" fill="#3C342D" />
        <path d="M13.4 18h21.2l.4 4H13Z" fill={C.danger} />
        <ellipse cx="24" cy="22.5" rx="19" ry="3.6" fill={C.ink900} />
      </g>
    </>
  ),

  /* sunny-side-up egg, yolk wobbling, steam on hover */
  breakfast: (
    <>
      <g stroke={C.ink300} strokeWidth="2" strokeLinecap="round" fill="none" className="ha-show">
        <path className="ha anim-steam" d="M19 12c-2.5-3 2.5-5 0-8" />
        <path className="ha anim-steam delay-2" d="M29 12c-2.5-3 2.5-5 0-8" />
      </g>
      <path
        d="M8 29c-2-8 5-13 11-11 4-5 13-4 15 3 7 1 9 9 4 13 0 7-9 10-14 6-6 4-15 1-14-6-3-1-3-4-2-5Z"
        fill="#fff"
        stroke={C.border}
        strokeWidth="1.6"
      />
      <g transform="translate(24 28)">
        <g className="ha ha-wobble">
          <circle r="7.5" fill={C.warning} />
          <circle cx="-2.4" cy="-2.6" r="2" fill="#fff" opacity=".5" />
        </g>
      </g>
    </>
  ),

  /* a coin that flips */
  budget: (
    <>
      <ellipse cx="24" cy="42" rx="10" ry="2.2" fill={C.ink900} opacity=".12" />
      <circle cx="30" cy="27" r="12" fill={C.brand200} />
      <g transform="translate(21 23)">
        <g className="ha ha-flip">
          <circle r="14" fill={C.warning} />
          <circle r="10.5" fill="none" stroke="#fff" strokeWidth="1.6" opacity=".7" />
          <text y="5" textAnchor="middle" fontSize="14" fontWeight="900" fill="#fff" fontFamily="Vazirmatn, Tahoma, sans-serif">
            ت
          </text>
        </g>
      </g>
    </>
  ),
};

export function OccasionIcon({ name, className }: { name: OccasionName; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={cn("size-12", className)} aria-hidden>
      {art[name]}
    </svg>
  );
}
