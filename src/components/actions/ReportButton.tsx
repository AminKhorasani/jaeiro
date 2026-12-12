"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { Field, Select, Textarea } from "@/components/ui/form";
import { reportReasonLabels } from "@/lib/labels";
import { cn } from "@/lib/cn";
import { Icon } from "@/components/ui/Icon";

const reasonsByEntity: Record<string, string[]> = {
  vendor: ["wrong_info", "closed_place", "wrong_address", "wrong_tag", "inappropriate_content"],
  review: ["inappropriate_review", "inappropriate_content"],
  event: ["wrong_event", "wrong_info", "inappropriate_content"],
  collection: ["inappropriate_content", "wrong_info"],
  tag: ["wrong_tag", "inappropriate_content"],
};

export function ReportButton({
  entityType,
  entityId,
  className,
  label = "گزارش مشکل",
}: {
  entityType: "vendor" | "review" | "event" | "collection" | "tag";
  entityId: string;
  className?: string;
  label?: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = React.useState(false);
  const [reason, setReason] = React.useState(reasonsByEntity[entityType]?.[0] ?? "wrong_info");
  const [details, setDetails] = React.useState("");
  const [busy, setBusy] = React.useState(false);

  async function submit() {
    setBusy(true);
    try {
      await api.post(`/reports`, { entity_type: entityType, entity_id: entityId, reason, details: details || null });
      toast.show("گزارش ثبت شد. ممنون که کمک کردی 🙏", "success");
      setOpen(false);
      setDetails("");
    } catch (e) {
      const err = e as Error & { status?: number };
      if (err.status === 401) {
        toast.show("برای گزارش باید وارد شوی.", "info");
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      } else toast.show(err.message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      <button onClick={() => setOpen(true)} className={cn("inline-flex items-center gap-1 text-sm text-ink-400 transition hover:text-danger", className)}>
        <Icon name="flag" className="size-4" />
        {label}
      </button>
      <Modal
        open={open}
        onClose={() => setOpen(false)}
        title="گزارش مشکل"
        footer={
          <>
            <Button onClick={submit} loading={busy}>ثبت گزارش</Button>
            <Button variant="ghost" onClick={() => setOpen(false)}>انصراف</Button>
          </>
        }
      >
        <Field label="مشکل چیه؟">
          <Select value={reason} onChange={(e) => setReason(e.target.value)}>
            {(reasonsByEntity[entityType] ?? Object.keys(reportReasonLabels)).map((r) => (
              <option key={r} value={r}>
                {reportReasonLabels[r]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="توضیح بیشتر (اختیاری)">
          <Textarea value={details} onChange={(e) => setDetails(e.target.value)} placeholder="هر چیزی که کمک می‌کنه..." maxLength={500} />
        </Field>
      </Modal>
    </>
  );
}
