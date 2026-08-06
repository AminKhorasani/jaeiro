"use client";
import * as React from "react";
import { cn } from "@/lib/cn";
import { toFaDigits } from "@/lib/format";

function Star({ filled, half, className }: { filled?: boolean; half?: boolean; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={cn("size-5", className)} fill={filled ? "currentColor" : "none"} stroke="currentColor" strokeWidth={1.5}>
      <path
        strokeLinejoin="round"
        d="M11.48 3.5a.56.56 0 0 1 1.04 0l2.08 4.7 5.1.46c.5.04.7.66.32 1l-3.86 3.4 1.15 5a.56.56 0 0 1-.84.6L12 15.9l-4.47 2.26a.56.56 0 0 1-.84-.6l1.15-5-3.86-3.4a.56.56 0 0 1 .32-1l5.1-.46 2.08-4.7Z"
      />
    </svg>
  );
}

/** Read-only star display with an optional numeric value. */
export function RatingStars({ value, count, size = "md" }: { value: number; count?: number; size?: "sm" | "md" }) {
  const rounded = Math.round(value);
  return (
    <span className={cn("inline-flex items-center gap-1 text-amber-500", size === "sm" && "text-sm")}>
      <span className="flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star key={i} filled={i <= rounded} className={size === "sm" ? "size-3.5" : "size-4"} />
        ))}
      </span>
      {value > 0 && <span className="font-semibold text-ink-700 tnum">{toFaDigits(value.toFixed(1))}</span>}
      {typeof count === "number" && <span className="text-xs text-ink-400">({toFaDigits(count)})</span>}
    </span>
  );
}

/** Interactive 1..5 rating selector for forms. */
export function RatingInput({ value, onChange, label }: { value: number; onChange: (v: number) => void; label?: string }) {
  const [hover, setHover] = React.useState(0);
  const shown = hover || value;
  return (
    <div className="flex items-center justify-between rounded-lg border border-ink-200 px-3 py-2">
      {label && <span className="text-sm text-ink-700">{label}</span>}
      <span className="flex text-amber-500" onMouseLeave={() => setHover(0)}>
        {[1, 2, 3, 4, 5].map((i) => (
          <button
            key={i}
            type="button"
            aria-label={`${i} ستاره`}
            onMouseEnter={() => setHover(i)}
            onClick={() => onChange(i)}
            className="p-0.5"
          >
            <Star filled={i <= shown} className="size-7" />
          </button>
        ))}
      </span>
    </div>
  );
}
