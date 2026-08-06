"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/client/api";

type StatusAction = { status: string; label: string; variant: "secondary" | "danger" | "outline" };

export function UserStatusActions({
  userId,
  currentStatus,
  isSuperAdmin,
}: {
  userId: string;
  currentStatus: string;
  isSuperAdmin: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [pending, setPending] = React.useState<StatusAction | null>(null);
  const [note, setNote] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  const actions: StatusAction[] = [];
  if (currentStatus !== "active") actions.push({ status: "active", label: "فعال‌سازی", variant: "secondary" });
  if (currentStatus === "active") actions.push({ status: "suspended", label: "تعلیق", variant: "outline" });
  if (isSuperAdmin && currentStatus !== "banned")
    actions.push({ status: "banned", label: "مسدودسازی (super admin)", variant: "danger" });
  if (isSuperAdmin && currentStatus !== "deleted")
    actions.push({ status: "deleted", label: "حذف (super admin)", variant: "danger" });

  async function submit() {
    if (!pending) return;
    setBusy(true);
    try {
      await api.patch(`/admin/users/${userId}`, { status: pending.status, note: note || undefined });
      toast.show("وضعیت تغییر کرد.", "success");
      setPending(null);
      setNote("");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {actions.map((a) => (
        <Button key={a.status} size="sm" variant={a.variant} onClick={() => setPending(a)}>
          {a.label}
        </Button>
      ))}

      <Modal
        open={!!pending}
        onClose={() => setPending(null)}
        title={pending?.label}
        footer={
          <>
            <Button variant={pending?.variant === "danger" ? "danger" : "primary"} loading={busy} onClick={submit}>
              تأیید
            </Button>
            <Button variant="ghost" onClick={() => setPending(null)}>
              انصراف
            </Button>
          </>
        }
      >
        <Field label="یادداشت (دلیل)" hint="در لاگ ممیزی ثبت می‌شود.">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
        </Field>
      </Modal>
    </div>
  );
}
