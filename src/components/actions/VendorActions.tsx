"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";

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

  const btn =
    "chip justify-center gap-1.5 whitespace-nowrap px-1.5 py-2.5 text-[13px] font-semibold transition duration-200 active:scale-[0.97] disabled:opacity-70 sm:px-3 sm:text-sm";
  const off = "border-ink-200 bg-surface text-ink-700 hover:border-brand-300 hover:text-brand-700";
  return (
    <div className={cn("gap-2", layout === "row" ? "grid grid-cols-3" : "flex flex-col")}>
      <button
        onClick={toggleSave}
        disabled={busy === "save"}
        aria-pressed={state.saved}
        className={cn(btn, state.saved ? "border-brand-500 bg-brand-50 text-brand-700" : off)}
      >
        <Icon name="bookmark" className={cn("size-4 sm:size-[18px]", state.saved && "fill-current anim-pop")} />
        {state.saved ? "ذخیره شد" : "ذخیره"}
      </button>
      <button
        onClick={() => toggleAction("want_to_go")}
        disabled={busy === "want_to_go"}
        aria-pressed={state.want_to_go}
        className={cn(btn, state.want_to_go ? "border-accent bg-brand-50 text-brand-800" : off)}
      >
        <Icon name="pin" className={cn("size-4 sm:size-[18px]", state.want_to_go && "anim-pop")} />
        می‌خوام برم
      </button>
      <button
        onClick={() => toggleAction("visited")}
        disabled={busy === "visited"}
        aria-pressed={state.visited}
        className={cn(btn, state.visited ? "border-leaf-500 bg-leaf-50 text-leaf-700" : off)}
      >
        <Icon name="check-circle" className={cn("size-4 sm:size-[18px]", state.visited && "anim-pop")} />
        رفتم
      </button>
    </div>
  );
}
