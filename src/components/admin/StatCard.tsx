import * as React from "react";
import Link from "next/link";
import { cn } from "@/lib/cn";
import { toFaDigits } from "@/lib/format";

export function StatCard({
  label,
  value,
  icon,
  href,
  alert,
  hint,
}: {
  label: string;
  value: number | string;
  icon?: React.ReactNode;
  href?: string;
  alert?: boolean;
  hint?: string;
}) {
  const display = typeof value === "number" ? toFaDigits(value) : value;
  const body = (
    <div
      className={cn(
        "flex flex-col gap-1 rounded-xl border bg-surface p-4 transition",
        alert && Number(value) > 0 ? "border-danger/30 bg-red-50/40 dark:bg-red-950/30" : "border-ink-100",
        href && "hover:border-brand-300 hover:shadow-sm",
      )}
    >
      <div className="flex items-center justify-between text-sm text-ink-500">
        <span>{label}</span>
        {icon && <span className="text-lg">{icon}</span>}
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-extrabold text-ink-900">{display}</span>
        {alert && Number(value) > 0 && <span className="text-danger">🔴</span>}
      </div>
      {hint && <span className="text-xs text-ink-400">{hint}</span>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}
