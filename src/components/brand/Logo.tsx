import { cn } from "@/lib/cn";

/**
 * Jaeiro logo system — VECTOR.
 *
 * The «ج» glyph with its pizza-slice cut-out, traced 1:1 from /public/brand/logo.png
 * (1254×1254 artboard coordinates). It is two plain paths — no masks, no ids — so it
 * renders identically in server components, can appear many times on a page, and the
 * slice can move independently:
 *   • on hover of any ancestor `.group` it lifts out like a slice being picked up;
 *   • `animate="loop"` makes it lift and settle continuously (loading states).
 * The PNG assets stay in /public/brand for favicons / OG.
 */

const BODY =
  "M819 298 L819 776 A192 192 0 1 1 447.9 706.9 L564 823 A58 58 0 0 0 663 782 L663 452 A156 156 0 0 1 819 298 Z";
const SLICE = "M619 584.2 L619 782 A14 14 0 0 1 595.1 791.9 L469.5 666.3 A192 192 0 0 1 619 584.2 Z";

type Anim = "hover" | "loop" | "none";

/** Bare glyph (no tile). Colour follows `currentColor` → defaults to brand orange. Pass `title=""` when decorative. */
export function LogoGlyph({
  className,
  animate = "hover",
  title = "جایی‌رو",
}: {
  className?: string;
  animate?: Anim;
  title?: string;
}) {
  return (
    <svg
      viewBox="425 288 404 690"
      className={cn("text-brand-500", className)}
      fill="currentColor"
      {...(title ? { role: "img", "aria-label": title } : { "aria-hidden": true })}
    >
      <path d={BODY} />
      <path
        d={SLICE}
        className={cn(animate === "hover" && "j-slice", animate === "loop" && "anim-slice-loop")}
      />
    </svg>
  );
}

/** Square app-icon tile: cream tile + glyph (matches the original PNG composition). */
export function LogoMark({
  size = 36,
  className,
  rounded = "rounded-2xl",
  animate = "hover",
}: {
  size?: number;
  className?: string;
  rounded?: string;
  animate?: Anim;
  /** kept for API compatibility with the old <Image>-based mark */
  priority?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center overflow-hidden bg-canvas ring-1 ring-ink-900/5",
        rounded,
        className,
      )}
      style={{ width: size, height: size }}
    >
      <svg viewBox="71 77 1110 1110" className="size-full text-brand-500" role="img" aria-label="جایی‌رو" fill="currentColor">
        <path d={BODY} />
        <path d={SLICE} className={cn(animate === "hover" && "j-slice", animate === "loop" && "anim-slice-loop")} />
      </svg>
    </span>
  );
}

/** Full lockup: brand mark + Persian wordmark. `responsive` hides the wordmark on small screens. */
export function Logo({
  size = 36,
  className,
  textClassName,
  responsive = false,
}: {
  size?: number;
  className?: string;
  textClassName?: string;
  responsive?: boolean;
  priority?: boolean;
}) {
  return (
    <span className={cn("group inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} />
      <span
        className={cn(
          "font-extrabold tracking-tight text-brand-600",
          responsive && "hidden sm:inline",
          textClassName,
        )}
      >
        جایی‌رو
      </span>
    </span>
  );
}
