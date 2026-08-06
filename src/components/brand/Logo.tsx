import Image from "next/image";
import { cn } from "@/lib/cn";

/**
 * Jaeiro logo system. Source asset: /public/brand/logo.png (square brand mark, baked cream bg).
 * All brand PNGs are identical, so the "mark" is the square; the full "logo" pairs the mark
 * with the Persian wordmark «جایی‌رو». Aspect ratio is always preserved (square mark).
 */

const MARK_SRC = "/brand/logo-mark@2x.png";

/** Compact square brand mark, rendered as a rounded app-icon tile. */
export function LogoMark({
  size = 36,
  className,
  rounded = "rounded-2xl",
  priority,
}: {
  size?: number;
  className?: string;
  rounded?: string;
  priority?: boolean;
}) {
  return (
    <span
      className={cn(
        "relative inline-block shrink-0 overflow-hidden bg-canvas ring-1 ring-ink-900/5",
        rounded,
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Image src={MARK_SRC} alt="جایی‌رو" width={size} height={size} priority={priority} className="size-full object-cover" />
    </span>
  );
}

/** Full lockup: brand mark + Persian wordmark. `responsive` hides the wordmark on small screens. */
export function Logo({
  size = 36,
  className,
  textClassName,
  responsive = false,
  priority,
}: {
  size?: number;
  className?: string;
  textClassName?: string;
  responsive?: boolean;
  priority?: boolean;
}) {
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark size={size} priority={priority} />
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
