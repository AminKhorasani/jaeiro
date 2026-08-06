"use client";
import * as React from "react";
import { cn } from "@/lib/cn";

export function Tabs({
  tabs,
  value,
  onChange,
}: {
  tabs: { key: string; label: React.ReactNode; count?: number }[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex gap-1 overflow-x-auto border-b border-ink-100 no-scrollbar">
      {tabs.map((t) => (
        <button
          key={t.key}
          onClick={() => onChange(t.key)}
          className={cn(
            "whitespace-nowrap border-b-2 px-4 py-2.5 text-sm font-semibold transition",
            value === t.key
              ? "border-brand-500 text-brand-600"
              : "border-transparent text-ink-500 hover:text-ink-700",
          )}
        >
          {t.label}
          {typeof t.count === "number" && <span className="ms-1 text-xs text-ink-400">({t.count})</span>}
        </button>
      ))}
    </div>
  );
}
