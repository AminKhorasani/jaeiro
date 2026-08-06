"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

type Action = "interested" | "going" | "went";

export function EventActions({ eventId, initial }: { eventId: string; initial: Action | null }) {
  const router = useRouter();
  const toast = useToast();
  const [current, setCurrent] = React.useState<Action | null>(initial);
  const [busy, setBusy] = React.useState(false);

  async function set(action: Action) {
    if (busy) return;
    const prev = current;
    const next = current === action ? null : action;
    setCurrent(next);
    setBusy(true);
    try {
      await api.post(`/events/${eventId}/actions`, { action_type: action, on: next !== null });
    } catch (e) {
      setCurrent(prev);
      const err = e as Error & { status?: number };
      if (err.status === 401) {
        toast.show("برای این کار باید وارد شوی.", "info");
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      } else toast.show(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  const items: { key: Action; label: string }[] = [
    { key: "interested", label: "علاقه‌مندم" },
    { key: "going", label: "می‌رم" },
    { key: "went", label: "رفتم" },
  ];
  return (
    <div className="grid grid-cols-3 gap-2">
      {items.map((it) => (
        <button
          key={it.key}
          onClick={() => set(it.key)}
          disabled={busy}
          className={cn(
            "chip justify-center py-2 text-sm font-semibold",
            current === it.key ? "border-brand-500 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-700",
          )}
        >
          {it.label}
        </button>
      ))}
    </div>
  );
}
