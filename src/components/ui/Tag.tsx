import * as React from "react";
import { cn } from "@/lib/cn";

/** A filter/category chip. Toggleable when `active` + `onClick` are provided. */
export function Tag({
  children,
  active,
  className,
  icon,
  ...props
}: React.HTMLAttributes<HTMLSpanElement> & { active?: boolean; icon?: React.ReactNode }) {
  return (
    <span
      className={cn(
        "chip",
        active
          ? "border-brand-500 bg-brand-50 text-brand-700"
          : "border-ink-200 bg-surface text-ink-600 hover:border-ink-300",
        props.onClick && "cursor-pointer",
        className,
      )}
      {...props}
    >
      {icon != null && <span aria-hidden className="shrink-0 leading-none">{icon}</span>}
      {children}
    </span>
  );
}

type Tone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";
const tones: Record<Tone, string> = {
  neutral: "bg-ink-100 text-ink-600",
  success: "bg-leaf-50 text-leaf-700",
  warning: "bg-amber-50 dark:bg-amber-500/15 text-amber-700 dark:text-amber-300",
  danger: "bg-red-50 dark:bg-red-950/40 text-danger",
  info: "bg-sky-50 text-sky-600",
  brand: "bg-brand-50 text-brand-700",
};

/** A small status pill. */
export function StatusPill({ children, tone = "neutral", className }: { children: React.ReactNode; tone?: Tone; className?: string }) {
  return (
    <span className={cn("inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold", tones[tone], className)}>
      {children}
    </span>
  );
}

/** Map common statuses to a tone (shared by user + admin). */
export function statusTone(status: string): Tone {
  switch (status) {
    case "approved":
    case "active":
    case "resolved":
      return "success";
    case "pending":
    case "open":
    case "in_progress":
    case "needs_more_info":
      return "warning";
    case "rejected":
    case "banned":
    case "closed":
    case "cancelled":
      return "danger";
    case "flagged":
    case "duplicate":
      return "info";
    default:
      return "neutral";
  }
}
