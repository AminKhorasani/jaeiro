"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";

export function SaveCollectionButton({ collectionId, initialSaved }: { collectionId: string; initialSaved: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [saved, setSaved] = React.useState(initialSaved);
  const [busy, setBusy] = React.useState(false);

  async function toggle() {
    const prev = saved;
    setSaved(!prev);
    setBusy(true);
    try {
      await api.post(`/collections/${collectionId}/save`, { on: !prev });
      toast.show(!prev ? "کالکشن ذخیره شد ✅" : "از ذخیره‌ها حذف شد", "success");
    } catch (e) {
      setSaved(prev);
      const err = e as Error & { status?: number };
      if (err.status === 401) {
        toast.show("برای ذخیره باید وارد شوی.", "info");
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      } else toast.show(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Button variant={saved ? "outline" : "primary"} onClick={toggle} loading={busy}>
      {saved ? "★ ذخیره شد" : "☆ ذخیره کالکشن"}
    </Button>
  );
}
