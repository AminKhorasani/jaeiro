import * as React from "react";
import { cn } from "@/lib/cn";

/** A card for moderation queues: a header row, a details body, and an actions footer. */
export function ModerationCard({
  title,
  subtitle,
  meta,
  children,
  actions,
  className,
}: {
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  meta?: React.ReactNode;
  children?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("rounded-xl border border-ink-100 bg-surface p-4", className)}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="font-bold text-ink-900">{title}</div>
          {subtitle && <div className="mt-0.5 text-sm text-ink-500">{subtitle}</div>}
        </div>
        {meta && <div className="flex flex-wrap items-center gap-2 text-xs text-ink-400">{meta}</div>}
      </div>
      {children && <div className="mt-3 text-sm text-ink-700">{children}</div>}
      {actions && <div className="mt-4 flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
