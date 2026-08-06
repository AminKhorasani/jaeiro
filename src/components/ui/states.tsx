import * as React from "react";
import { cn } from "@/lib/cn";
import { LogoMark } from "@/components/brand/Logo";

/** Branded loading state: pulsing Jaeiro mark + optional label. */
export function BrandLoading({ label = "در حال بارگذاری…", className }: { label?: string; className?: string }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 py-12 text-center", className)}>
      <LogoMark size={48} className="animate-pulse" />
      <span className="text-sm text-ink-500">{label}</span>
    </div>
  );
}

export function Spinner({ className }: { className?: string }) {
  return <span className={cn("inline-block size-5 animate-spin rounded-full border-2 border-ink-300 border-t-brand-500", className)} />;
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-md bg-ink-100", className)} />;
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

export function EmptyState({
  title,
  description,
  icon = "🍽️",
  brandMark = false,
  action,
  className,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  /** Show the Jaeiro brand mark instead of the emoji icon. */
  brandMark?: boolean;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-3xl border border-dashed border-ink-200 bg-surface-warm/60 px-6 py-12 text-center", className)}>
      {brandMark ? <LogoMark size={52} className="mb-3 opacity-90" /> : <div className="mb-3 text-4xl">{icon}</div>}
      <h3 className="text-lg font-bold text-ink-800">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-sm text-ink-500">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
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
    <div className="flex flex-col items-center justify-center rounded-lg border border-red-100 bg-red-50/50 px-6 py-10 text-center">
      <div className="mb-2 text-3xl">😕</div>
      <h3 className="font-bold text-ink-800">{title}</h3>
      <p className="mt-1 text-sm text-ink-500">{description}</p>
      {onRetry && (
        <button onClick={onRetry} className="mt-4 rounded-lg bg-ink-800 px-4 py-2 text-sm font-semibold text-white">
          تلاش مجدد
        </button>
      )}
    </div>
  );
}
