import * as React from "react";
import { cn } from "@/lib/cn";
import { LogoGlyph, LogoMark } from "@/components/brand/Logo";
import { Spot, type SpotName } from "@/components/illustrations/Spot";

/** Branded loading state: the «ج» with its pizza slice lifting and settling. */
export function BrandLoading({ label = "در حال بارگذاری…", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-4 py-16 text-center", className)} role="status" aria-live="polite">
      <div className="relative flex size-20 items-center justify-center">
        <span className="absolute inset-0 rounded-full bg-brand-100 anim-pulse-ring" />
        <span className="absolute inset-2 rounded-full bg-brand-50" />
        <LogoGlyph animate="loop" className="relative h-11 w-auto" />
      </div>
      <span className="text-sm font-medium text-ink-500">{label}</span>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <span className={cn("inline-block size-5 animate-spin rounded-full border-2 border-ink-300 border-t-brand-500", className)} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("shimmer rounded-md bg-ink-100", className)} />;
}

export function CardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <Skeleton className="h-40 w-full rounded-none" />
      <div className="space-y-2 p-4">
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="h-3 w-1/2" />
        <Skeleton className="h-3 w-1/3" />
      </div>
    </div>
  );
}

/** Map the legacy emoji `icon` prop to an animated illustration where one fits. */
const emojiToSpot: Record<string, SpotName> = {
  "🎟️": "ticket",
  "🏆": "trophy",
  "✍️": "review",
  "📝": "review",
  "➕": "store",
  "📚": "collection",
  "🔍": "search",
  "🔎": "search",
  "🗺️": "search",
  "🔖": "bookmark",
  "⭐": "bookmark",
  "★": "bookmark",
  "🧭": "discover",
  "❤️": "bookmark",
  "🍽️": "plate",
  "📍": "lost",
  "✅": "discover",
  "👣": "discover",
};

export function EmptyState({
  title,
  description,
  icon,
  illustration,
  brandMark = false,
  action,
  className,
}: {
  title: string;
  description?: string;
  /** Legacy: an emoji. Known emojis are upgraded to an animated illustration. */
  icon?: React.ReactNode;
  /** Animated illustration to show (preferred over `icon`). */
  illustration?: SpotName;
  /** Show the Jaeiro brand mark instead of an illustration. */
  brandMark?: boolean;
  action?: React.ReactNode;
  className?: string;
}) {
  const spot: SpotName | undefined =
    illustration ?? (typeof icon === "string" ? emojiToSpot[icon] : undefined) ?? (icon ? undefined : "plate");

  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink-200 bg-surface-warm/70 px-6 py-10 text-center",
        className,
      )}
    >
      {brandMark ? (
        <LogoMark size={56} className="mb-3" animate="loop" />
      ) : spot ? (
        <Spot name={spot} className="mb-2 w-36" />
      ) : (
        <div className="mb-3 flex size-16 items-center justify-center rounded-full bg-brand-50 text-3xl anim-bob">{icon}</div>
      )}
      <h3 className="text-lg font-bold text-ink-800">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm leading-6 text-ink-500">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "یه چیزی درست پیش نرفت",
  description = "لطفاً دوباره تلاش کن.",
  onRetry,
}: {
  title?: string;
  description?: string;
  onRetry?: () => void;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-3xl border border-red-100 bg-red-50/50 dark:border-red-900/40 dark:bg-red-950/30 px-6 py-10 text-center">
      <Spot name="lost" className="mb-2 w-32" />
      <h3 className="font-bold text-ink-800">{title}</h3>
      <p className="mt-1 text-sm text-ink-500">{description}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 rounded-lg bg-night px-4 py-2 text-sm font-semibold text-white transition hover:bg-black">
          تلاش مجدد
        </button>
      )}
    </div>
  );
}
