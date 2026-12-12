"use client";
import * as React from "react";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";

export function ShareButton({ title, className }: { title?: string; className?: string }) {
  const toast = useToast();
  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: title || "جایی‌رو", url });
      else {
        await navigator.clipboard.writeText(url);
        toast.show("لینک کپی شد ✅", "success");
      }
    } catch {
      /* user cancelled */
    }
  }
  return (
    <button onClick={share} className={cn("chip border-ink-200 px-3 py-2 text-sm text-ink-700 hover:border-brand-300 hover:text-brand-700", className)}>
      <Icon name="share" className="size-4" />
      اشتراک‌گذاری
    </button>
  );
}
