"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";

type State = { saved: boolean; want_to_go: boolean; visited: boolean };

export function VendorActions({
  vendorId,
  initial,
  layout = "row",
}: {
  vendorId: string;
  initial: State;
  layout?: "row" | "stack";
}) {
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = React.useState<State>(initial);
  const [busy, setBusy] = React.useState<string | null>(null);

  function gate(e: Error & { status?: number }) {
    if (e.status === 401) {
      toast.show("برای این کار باید وارد شوی.", "info");
      router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return true;
    }
    return false;
  }

  async function toggleSave() {
    const prev = state.saved;
    setState((s) => ({ ...s, saved: !prev }));
    setBusy("save");
    try {
      await api.post(`/vendors/${vendorId}/save`, { on: !prev });
      toast.show(!prev ? "ذخیره شد ✅" : "از ذخیره‌ها حذف شد", "success");
    } catch (e) {
      setState((s) => ({ ...s, saved: prev }));
      if (!gate(e as Error & { status?: number })) toast.show((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  async function toggleAction(action: "want_to_go" | "visited") {
    const prev = state[action];
    setState((s) => ({ ...s, [action]: !prev }));
    setBusy(action);
    try {
      await api.post(`/vendors/${vendorId}/actions`, { action_type: action, on: !prev });
      toast.show(
        action === "visited" ? (!prev ? "ثبت شد که رفتی 👏" : "حذف شد") : !prev ? "به لیست «می‌خوام برم» اضافه شد" : "حذف شد",
        "success",
      );
    } catch (e) {
      setState((s) => ({ ...s, [action]: prev }));
      if (!gate(e as Error & { status?: number })) toast.show((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  const btn = "chip justify-center py-2 text-sm font-semibold";
  return (
    <div className={cn("gap-2", layout === "row" ? "grid grid-cols-3" : "flex flex-col")}>
      <button onClick={toggleSave} disabled={busy === "save"} className={cn(btn, state.saved ? "border-brand-500 bg-brand-50 text-brand-700" : "border-ink-200 text-ink-700")}>
        {state.saved ? "★ ذخیره شد" : "☆ ذخیره"}
      </button>
      <button onClick={() => toggleAction("want_to_go")} disabled={busy === "want_to_go"} className={cn(btn, state.want_to_go ? "border-sky-500 bg-sky-50 text-sky-600" : "border-ink-200 text-ink-700")}>
        می‌خوام برم
      </button>
      <button onClick={() => toggleAction("visited")} disabled={busy === "visited"} className={cn(btn, state.visited ? "border-leaf-500 bg-leaf-50 text-leaf-700" : "border-ink-200 text-ink-700")}>
        رفتم
      </button>
    </div>
  );
}
