import { cn } from "@/lib/cn";

/**
 * Big animated logo for loading moments (e.g. the home map while Leaflet loads).
 *
 * The «ج» with its pizza-slice cut-out, same paths as <LogoGlyph>. On a loop:
 *   1. the slice is pulled out of the «ج» (a few sparks fly from the socket)
 *   2. it is tossed up and spins a full turn, like pizza dough
 *   3. it drops back into place with a squash-and-settle, and the «ج» gives a small bounce
 * A warm halo breathes behind it. Pure CSS (globals.css `.jl-*`), so it works in server
 * components and before any JS; prefers-reduced-motion shows the still logo.
 */

const BODY =
  "M819 298 L819 776 A192 192 0 1 1 447.9 706.9 L564 823 A58 58 0 0 0 663 782 L663 452 A156 156 0 0 1 819 298 Z";
const SLICE = "M619 584.2 L619 782 A14 14 0 0 1 595.1 791.9 L469.5 666.3 A192 192 0 0 1 619 584.2 Z";

export function LogoLoader({
  className,
  label = "در حال بارگذاری…",
  tone = "dark",
}: {
  className?: string;
  label?: string;
  /** Background it sits on — sets the label colour. */
  tone?: "dark" | "light" | "hero";
}) {
  return (
    <div className={cn("flex flex-col items-center gap-5", className)} role="status" aria-live="polite">
      <div className="relative">
        <span className="jl-halo pointer-events-none absolute inset-0 -m-10 rounded-full" aria-hidden />
        <svg viewBox="380 250 480 760" className="relative h-36 w-auto overflow-visible sm:h-44" aria-hidden>
          <g className="jl-body">
            <path d={BODY} fill="#F2620E" />
          </g>
          {/* sparks that fly out of the socket as the slice is pulled */}
          <circle className="jl-spark jl-spark-1" cx="520" cy="640" r="20" fill="#FFC59B" />
          <circle className="jl-spark jl-spark-2" cx="560" cy="610" r="15" fill="#FF9E67" />
          <circle className="jl-spark jl-spark-3" cx="490" cy="690" r="13" fill="#FFE3C7" />
          <g className="jl-slice">
            <path d={SLICE} fill="#F2620E" />
            {/* toppings show only while the slice is out of the «ج» */}
            <circle className="jl-topping" cx="586" cy="655" r="15" fill="#FFE3C7" />
            <circle className="jl-topping" cx="597" cy="737" r="11" fill="#FFE3C7" />
          </g>
        </svg>
      </div>
      <span className={cn("flex items-center gap-2 text-sm font-semibold", tone === "dark" ? "text-white/75" : tone === "hero" ? "text-hero-fg/70" : "text-ink-500")}>
        {label}
        <span className="inline-flex items-center gap-1 text-brand-400" aria-hidden>
          <span className="typing-dot" />
          <span className="typing-dot" />
          <span className="typing-dot" />
        </span>
      </span>
    </div>
  );
}
