"use client";
import * as React from "react";
import { cn } from "@/lib/cn";
import { C } from "./palette";

/**
 * Home hero — a living vector scene of Tehran.
 *
 * It follows the time of day (`phase`): the sun rises behind Alborz in the morning, sits
 * high at noon, sinks behind the mountains at dusk, and at night becomes a crescent moon
 * over a dark sky with stars and lit windows. Every colour change is a CSS `fill`
 * transition, so switching phase melts from one sky into the next.
 * Layers shift slightly with the pointer (parallax); the celestial body is a button that
 * advances the time of day.
 *
 * Palette: brand tokens only — the night sky is the brand's warm ink ramp, not a new blue.
 * SVG rule: CSS `transform` overrides the SVG `transform` attribute, so every animated
 * element sits INSIDE a positioned <g>. All motion stops under prefers-reduced-motion.
 */

export type Phase = "morning" | "noon" | "evening" | "night";
export const PHASES: Phase[] = ["morning", "noon", "evening", "night"];

const INK600 = "#574C43";
const INK700 = "#3C342D";
const INK800 = "#2A2520";

type Look = {
  halo: string; haloOpacity: number;
  sky: string;
  orb: string; orbGlow: string; orbX: number; orbY: number; orbR: number;
  bite: number; // 0 = full disc (sun), 1 = crescent (moon)
  cloud: string; cloudOpacity: number;
  mountain: string; snow: string;
  building: string; window: string; windowOpacity: number;
  ground: string; groundGlow: string;
  stars: number;
};

const LOOKS: Record<Phase, Look> = {
  morning: {
    halo: C.brand100, haloOpacity: 0.6, sky: C.surfaceWarm,
    orb: C.brand300, orbGlow: C.brand200, orbX: 426, orbY: 260, orbR: 24, bite: 0,
    cloud: "#fff", cloudOpacity: 1,
    mountain: C.ink100, snow: "#fff",
    building: C.brand200, window: "#fff", windowOpacity: 0.75,
    ground: C.border, groundGlow: C.brand100, stars: 0,
  },
  noon: {
    halo: C.brand100, haloOpacity: 0.55, sky: C.brand50,
    orb: C.brand300, orbGlow: C.brand200, orbX: 345, orbY: 92, orbR: 22, bite: 0,
    cloud: "#fff", cloudOpacity: 1,
    mountain: C.ink100, snow: "#fff",
    building: C.brand200, window: "#fff", windowOpacity: 0.75,
    ground: C.border, groundGlow: C.brand100, stars: 0,
  },
  evening: {
    halo: C.brand300, haloOpacity: 0.55, sky: C.brand200,
    orb: C.brand500, orbGlow: C.brand400, orbX: 236, orbY: 224, orbR: 30, bite: 0,
    cloud: C.brand50, cloudOpacity: 0.9,
    mountain: C.brand300, snow: C.brand50,
    building: C.brand700, window: C.warning, windowOpacity: 0.95,
    ground: C.brand800, groundGlow: C.brand300, stars: 0,
  },
  night: {
    halo: INK700, haloOpacity: 0.9, sky: INK800,
    orb: C.canvas, orbGlow: C.ink500, orbX: 345, orbY: 96, orbR: 20, bite: 1,
    cloud: "#fff", cloudOpacity: 0.08,
    mountain: INK600, snow: C.ink300,
    building: INK700, window: C.warning, windowOpacity: 0.95,
    ground: INK600, groundGlow: INK700, stars: 1,
  },
};

const GLYPH_BODY =
  "M819 298 L819 776 A192 192 0 1 1 447.9 706.9 L564 823 A58 58 0 0 0 663 782 L663 452 A156 156 0 0 1 819 298 Z";
const GLYPH_SLICE = "M619 584.2 L619 782 A14 14 0 0 1 595.1 791.9 L469.5 666.3 A192 192 0 0 1 619 584.2 Z";

/** Colour / opacity / position changes melt between phases. */
const T = "sky-t";

function Pin({ color }: { color: string }) {
  return (
    <g>
      <ellipse cx="0" cy="1" rx="7" ry="2.2" fill={C.ink900} opacity=".12" />
      <path d="M0 0C-4-8-12-14-12-22a12 12 0 1 1 24 0C12-14 4-8 0 0Z" fill={color} />
      <circle cx="0" cy="-22" r="4.6" fill="#fff" />
    </g>
  );
}

function Bubble({ w = 84, h = 84, children }: { w?: number; h?: number; children: React.ReactNode }) {
  return (
    <g>
      <rect x="2" y="5" width={w} height={h} rx="22" fill={C.ink900} opacity=".08" />
      <rect width={w} height={h} rx="22" fill="#fff" stroke={C.border} />
      {children}
    </g>
  );
}

function Sparkle({ x, y, s = 1, color = C.warning, delay = "" }: { x: number; y: number; s?: number; color?: string; delay?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path className={cn("anim-twinkle", delay)} d="M0-9C1-3 3-1 9 0 3 1 1 3 0 9-1 3-3 1-9 0-3-1-1-3 0-9Z" fill={color} />
    </g>
  );
}

/** Parallax layer: shifts by `depth` px as the pointer moves (CSS vars set on the <svg>). */
function Layer({ depth, children }: { depth: number; children: React.ReactNode }) {
  return (
    <g
      className="parallax-layer"
      style={{ transform: `translate(calc(var(--px, 0) * ${depth}px), calc(var(--py, 0) * ${depth * 0.6}px))` }}
    >
      {children}
    </g>
  );
}

const STARS: [number, number, number, string][] = [
  [150, 150, 1.6, ""], [205, 108, 1.2, "delay-2"], [262, 132, 1.8, "delay-4"], [300, 86, 1.1, "delay-1"],
  [420, 128, 1.5, "delay-3"], [452, 208, 1.2, "delay-5"], [180, 196, 1.1, "delay-6"], [400, 80, 1.3, "delay-2"],
  [236, 176, 1.2, "delay-3"], [130, 250, 1.3, "delay-5"], [470, 262, 1.4, "delay-1"],
];

export function HeroScene({
  phase,
  onNextPhase,
  className,
}: {
  phase: Phase;
  onNextPhase?: () => void;
  className?: string;
}) {
  const L = LOOKS[phase];
  const ref = React.useRef<SVGSVGElement>(null);
  const frame = React.useRef(0);

  function onPointerMove(e: React.PointerEvent<SVGSVGElement>) {
    if (e.pointerType === "touch") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ref.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width - 0.5) * 2;
    const py = ((e.clientY - r.top) / r.height - 0.5) * 2;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--px", px.toFixed(3));
      el.style.setProperty("--py", py.toFixed(3));
    });
  }
  function onPointerLeave() {
    cancelAnimationFrame(frame.current);
    ref.current?.style.setProperty("--px", "0");
    ref.current?.style.setProperty("--py", "0");
  }
  React.useEffect(() => () => cancelAnimationFrame(frame.current), []);

  const windows: [number, number, number, number][] = [
    [101, 294, 5, 6], [111, 294, 5, 6], [101, 306, 5, 6], [219, 280, 4, 6], [227, 280, 4, 6], [219, 294, 4, 6],
    [323, 288, 5, 6], [332, 300, 5, 6], [420, 298, 5, 6], [430, 298, 5, 6], [246, 300, 5, 6], [258, 312, 5, 6], [452, 312, 5, 6],
  ];

  return (
    <svg
      ref={ref}
      viewBox="0 0 560 460"
      className={cn("h-auto w-full touch-pan-y", className)}
      role="img"
      aria-label="نمای تهران که با ساعت روز عوض می‌شه"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
    >
      {/* sky: halo + disc */}
      <circle className={T} cx="290" cy="245" r="205" fill={L.halo} opacity={L.haloOpacity} />
      <circle className={T} cx="295" cy="240" r="165" fill={L.sky} />

      <defs>
        <clipPath id="hero-sky-clip">
          <circle cx="295" cy="240" r="165" />
        </clipPath>
      </defs>

      {/* stars (night) */}
      <g className={T} opacity={L.stars} aria-hidden>
        {STARS.map(([x, y, r, d], i) => (
          <g key={i} transform={`translate(${x} ${y})`}>
            <circle className={cn("anim-twinkle", d)} r={r} fill={C.canvas} />
          </g>
        ))}
      </g>

      {/* sun / moon — click to move time forward */}
      <Layer depth={5}>
        <g clipPath="url(#hero-sky-clip)">
          <g className="orb-move" style={{ transform: `translate(${L.orbX}px, ${L.orbY}px)` }}>
            <circle className={cn("anim-pulse-ring", T)} r={L.orbR + 4} fill={L.orbGlow} />
            <circle className={T} r={L.orbR + 5} fill={L.orbGlow} opacity=".55" />
            <circle className={T} r={L.orbR} fill={L.orb} />
            {/* the "bite" turns the disc into a crescent at night */}
            <circle className={T} cx={L.orbR * 0.45} cy={-L.orbR * 0.3} r={L.orbR * 0.9} fill={L.sky} opacity={L.bite} />
            {/* Pointer shortcut only — the labelled, keyboard-accessible control is the phase
                switch rendered by HomeHero, so nothing is lost without a mouse. */}
            {onNextPhase && <circle r="34" fill="transparent" className="cursor-pointer" onClick={onNextPhase} />}
          </g>
        </g>
      </Layer>

      {/* drifting clouds */}
      <Layer depth={8}>
        <g className={T} opacity={L.cloudOpacity}>
          <g transform="translate(150 70)">
            <g className="anim-wave">
              <ellipse className={T} cx="0" cy="0" rx="34" ry="11" fill={L.cloud} />
              <ellipse className={T} cx="14" cy="-8" rx="18" ry="10" fill={L.cloud} />
            </g>
          </g>
          <g transform="translate(455 105)">
            <g className="anim-wave delay-3">
              <ellipse className={T} cx="0" cy="0" rx="26" ry="8" fill={L.cloud} />
              <ellipse className={T} cx="-9" cy="-6" rx="13" ry="8" fill={L.cloud} />
            </g>
          </g>
        </g>
      </Layer>

      {/* Alborz + skyline + landmarks */}
      <Layer depth={3}>
        <path className={T} d="M70 330 160 222l46 50 64-92 72 86 46-44 86 108Z" fill={L.mountain} />
        <g className={T} fill={L.snow}>
          <path d="M270 180l-18 22 11-3 8 8 10-7 9 5Z" />
          <path d="M160 222l-13 15 8-2 6 6 7-5 6 3Z" />
          <path d="M388 222l-10 11 7-1 5 5 6-4 4 2Z" />
        </g>
      </Layer>

      <Layer depth={1.5}>
        <g className={T} fill={L.building}>
          <rect x="96" y="286" width="26" height="46" rx="3" />
          <rect x="214" y="270" width="22" height="62" rx="3" />
          <rect x="240" y="292" width="30" height="40" rx="3" />
          <rect x="318" y="278" width="24" height="54" rx="3" />
          <rect x="414" y="290" width="28" height="42" rx="3" />
          <rect x="446" y="304" width="22" height="28" rx="3" />
        </g>
        <g className={T} fill={L.window} opacity={L.windowOpacity}>
          {windows.map(([x, y, w, h], i) => (
            <rect key={i} x={x} y={y} width={w} height={h} rx="1" />
          ))}
        </g>

        {/* Azadi tower */}
        <path
          fillRule="evenodd"
          fill={C.accent}
          d="M140 332c10-30 18-62 25-96l3-14h10l3 14c7 34 15 66 25 96Zm18 0c3-26 8-47 15-62 7 15 12 36 15 62Z"
        />
        <rect x="162" y="214" width="22" height="9" rx="2.5" fill={C.accent} />

        {/* Milad tower */}
        <g fill={C.accent}>
          <rect x="383.5" y="112" width="2.6" height="52" rx="1.3" />
          <path d="M377 332h16l-4-160h-8Z" />
          <ellipse cx="385" cy="178" rx="24" ry="9" />
          <ellipse cx="385" cy="166" rx="15" ry="6.5" />
        </g>
        <g transform="translate(385 112)">
          <circle className="anim-twinkle" r="3.2" fill={C.brand500} />
        </g>
        <g fill={phase === "night" || phase === "evening" ? C.warning : "#fff"} className={T}>
          <circle cx="372" cy="178" r="1.6" className="anim-twinkle" />
          <circle cx="385" cy="180" r="1.6" className="anim-twinkle delay-2" />
          <circle cx="398" cy="178" r="1.6" className="anim-twinkle delay-4" />
        </g>

        {/* ground */}
        <rect className={T} x="44" y="330" width="472" height="9" rx="4.5" fill={L.ground} />
      </Layer>

      <ellipse className={T} cx="290" cy="372" rx="210" ry="22" fill={L.groundGlow} opacity=".6" />

      {/* dotted route between spots */}
      <path
        className="anim-dash-loop"
        d="M120 372C170 312 228 380 290 334S410 318 452 366"
        fill="none"
        stroke={C.brand500}
        strokeWidth="3.2"
        strokeLinecap="round"
      />

      {/* side pins drop in */}
      <g transform="translate(120 374)">
        <g className="anim-drop delay-2"><Pin color={C.accent} /></g>
      </g>
      <g transform="translate(452 368)">
        <g className="anim-drop delay-4"><Pin color={C.leaf} /></g>
      </g>

      {/* main pin — the Jaeiro glyph */}
      <g transform="translate(290 338)">
        <ellipse className="anim-pulse-ring" cx="0" cy="2" rx="22" ry="6" fill={C.brand500} />
        <g className="anim-drop">
          <g className="anim-float">
            <ellipse cx="0" cy="3" rx="14" ry="4" fill={C.ink900} opacity=".14" />
            <path d="M0 0C-9-18-30-32-30-56a30 30 0 1 1 60 0C30-32 9-18 0 0Z" fill={C.brand500} />
            <circle cx="0" cy="-56" r="21" fill="#fff" />
            <svg x="-11" y="-75" width="22" height="38" viewBox="425 288 404 690">
              <path d={GLYPH_BODY} fill={C.brand500} />
              <path d={GLYPH_SLICE} fill={C.brand500} className="anim-slice-loop" />
            </svg>
          </g>
        </g>
      </g>

      {/* floating bubbles — nearest layer, moves the most */}
      <Layer depth={14}>
        {/* rating chip */}
        <g transform="translate(318 222)">
          <g className="anim-pop delay-5">
            <g className="anim-float delay-2">
              <rect x="1" y="4" width="78" height="32" rx="16" fill={C.ink900} opacity=".08" />
              <rect width="78" height="32" rx="16" fill="#fff" stroke={C.border} />
              <path d="m19 8 2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8Z" fill={C.warning} />
              <text x="58" y="21.5" textAnchor="middle" fontSize="14" fontWeight="800" fill={C.ink900} fontFamily="Vazirmatn, Tahoma, sans-serif">۴٫۸</text>
            </g>
          </g>
        </g>

        {/* coffee with live steam */}
        <g transform="translate(40 120)">
          <g className="anim-float">
            <Bubble>
              <g stroke={C.ink300} strokeWidth="2.6" strokeLinecap="round" fill="none">
                <path className="anim-steam" d="M32 30c-4-5 4-8 0-13" />
                <path className="anim-steam delay-2" d="M42 28c-4-5 4-8 0-13" />
                <path className="anim-steam delay-4" d="M52 30c-4-5 4-8 0-13" />
              </g>
              <ellipse cx="42" cy="66" rx="25" ry="5" fill={C.border} />
              <path d="M22 38h40v12a20 16 0 0 1-40 0Z" fill={C.accent} />
              <ellipse cx="42" cy="38" rx="20" ry="4.2" fill={C.brand800} />
              <path d="M62 42c8 0 8 12 0 12" fill="none" stroke={C.accent} strokeWidth="4" strokeLinecap="round" />
            </Bubble>
          </g>
        </g>

        {/* burger */}
        <g transform="translate(452 168)">
          <g className="anim-float delay-3">
            <Bubble w={80} h={80}>
              <path d="M16 40c2-16 46-16 48 0Z" fill={C.warning} />
              <g fill="#fff"><ellipse cx="30" cy="31" rx="2" ry="1.2" /><ellipse cx="40" cy="27" rx="2" ry="1.2" /><ellipse cx="50" cy="31" rx="2" ry="1.2" /></g>
              <path d="M14 42q4 5 8 0t8 0 8 0 8 0 8 0 8 0 8 0" fill="none" stroke={C.leaf} strokeWidth="4" strokeLinecap="round" />
              <path d="M18 47h44l-6 6-6-4-8 5-8-5-6 4Z" fill={C.warning} opacity=".85" />
              <rect x="16" y="48" width="48" height="9" rx="4.5" fill={C.brand800} />
              <rect x="16" y="59" width="48" height="9" rx="4.5" fill={C.warning} />
            </Bubble>
          </g>
        </g>

        {/* ice cream */}
        <g transform="translate(24 236)">
          <g className="anim-float delay-5">
            <Bubble w={72} h={84}>
              <path d="M24 42h24l-12 32Z" fill={C.warning} />
              <path d="M28 48l14 8M26 54l12 7M44 48l-12 14" stroke={C.brand700} strokeWidth="1.4" opacity=".45" />
              <circle cx="30" cy="36" r="11" fill={C.brand300} />
              <circle cx="43" cy="36" r="11" fill={C.brand50} stroke={C.border} />
              <circle cx="36" cy="25" r="11" fill={C.brand400} />
              <g transform="translate(37 12)">
                <g className="anim-bob"><circle r="4.5" fill={C.danger} /><path d="M0-4c1-4 4-6 6-6" stroke={C.leaf} strokeWidth="1.6" fill="none" strokeLinecap="round" /></g>
              </g>
            </Bubble>
          </g>
        </g>
      </Layer>

      <Sparkle x={252} y={140} s={1.1} />
      <Sparkle x={432} y={64} s={0.8} color={C.brand400} delay="delay-2" />
      <Sparkle x={128} y={210} s={0.7} color={C.brand400} delay="delay-4" />
      <Sparkle x={505} y={290} s={0.9} delay="delay-3" />
    </svg>
  );
}
