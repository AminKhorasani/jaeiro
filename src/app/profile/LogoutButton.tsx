"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/Button";
import { useToast } from "@/components/ui/Toast";

export function LogoutButton() {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = React.useState(false);

  async function logout() {
    setBusy(true);
    try {
      await api.post("/auth/logout");
      toast.show("خارج شدی. بازم بیا 👋", "success");
      router.push("/");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
      setBusy(false);
    }
  }

  return (
    <Button variant="ghost" size="sm" loading={busy} onClick={logout} type="button">
      خروج
    </Button>
  );
}
