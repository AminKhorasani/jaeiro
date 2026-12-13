"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { Field, Textarea, Input } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { StatusPill, statusTone } from "@/components/ui/Tag";
import { ModerationCard } from "@/components/admin/ModerationCard";
import { api } from "@/lib/client/api";
import { submissionStatusLabels, vendorTypeLabels, labelOr } from "@/lib/labels";
import { timeAgoFa, toFaDigits } from "@/lib/format";

export type AdminSubmissionRow = {
  id: string;
  status: string;
  name: string;
  vendor_type: string;
  address: string | null;
  neighborhood: string | null;
  phone: string | null;
  instagram_handle: string | null;
  note: string | null;
  suggested_tags: string[];
  user_has_experience: boolean;
  submitter: string;
  submitter_reputation: number;
  admin_note: string | null;
  created_at: string;
};

const STATUSES = ["pending", "approved", "rejected", "duplicate", "needs_more_info"] as const;
type Action = "approve" | "reject" | "duplicate" | "needs_more_info";

const ACTION_LABELS: Record<Action, string> = {
  approve: "تأیید و ساخت وندور",
  reject: "رد",
  duplicate: "تکراری",
  needs_more_info: "نیاز به اطلاعات بیشتر",
};

export function SubmissionsModeration({
  rows,
  status,
  counts,
}: {
  rows: AdminSubmissionRow[];
  status: string;
  counts: Record<string, number>;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [modal, setModal] = React.useState<{ row: AdminSubmissionRow; action: Action } | null>(null);
  const [note, setNote] = React.useState("");
  const [dupId, setDupId] = React.useState("");

  function openModal(row: AdminSubmissionRow, action: Action) {
    setModal({ row, action });
    setNote(row.admin_note || "");
    setDupId("");
  }

  async function submit() {
    if (!modal) return;
    setBusy(modal.row.id);
    try {
      await api.post(`/admin/vendor-submissions/${modal.row.id}/moderate`, {
        action: modal.action,
        admin_note: note || undefined,
        duplicate_of_vendor_id: modal.action === "duplicate" ? dupId || undefined : undefined,
      });
      toast.show("انجام شد.", "success");
      setModal(null);
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  const noteRequired = modal?.action === "reject" || modal?.action === "needs_more_info";

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-ink-900">درخواست وندورها</h1>

      <Tabs
        value={status}
        onChange={(k) => router.push(`/admin/vendor-submissions?status=${k}`)}
        tabs={STATUSES.map((s) => ({ key: s, label: submissionStatusLabels[s], count: counts[s] }))}
      />

      <div className="space-y-3">
        {rows.length === 0 && (
          <div className="rounded-lg border border-dashed border-ink-200 bg-surface px-6 py-10 text-center text-sm text-ink-500">
            درخواستی در این وضعیت نیست.
          </div>
        )}
        {rows.map((r) => (
          <ModerationCard
            key={r.id}
            title={
              <span className="flex flex-wrap items-center gap-2">
                {r.name}
                <StatusPill tone={statusTone(r.status)}>
                  {labelOr(submissionStatusLabels, r.status)}
                </StatusPill>
              </span>
            }
            subtitle={
              <>
                {labelOr(vendorTypeLabels, r.vendor_type)} · {r.submitter} (اعتبار{" "}
                {toFaDigits(r.submitter_reputation)})
              </>
            }
            meta={<span>{timeAgoFa(r.created_at)}</span>}
            actions={
              r.status === "pending" || r.status === "needs_more_info" ? (
                <>
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={busy === r.id}
                    onClick={() => openModal(r, "approve")}
                  >
                    ✓ تأیید (+۲۵)
                  </Button>
                  <Button size="sm" variant="danger" onClick={() => openModal(r, "reject")}>
                    ✗ رد
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => openModal(r, "duplicate")}>
                    🔁 تکراری
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => openModal(r, "needs_more_info")}>
                    ℹ اطلاعات بیشتر
                  </Button>
                </>
              ) : (
                <span className="text-xs text-ink-400">رسیدگی‌شده</span>
              )
            }
          >
            <div className="space-y-1 text-sm text-ink-600">
              {r.address && <div>📍 {r.address}</div>}
              {r.neighborhood && <div>محله: {r.neighborhood}</div>}
              {r.phone && <div>تلفن: {r.phone}</div>}
              {r.instagram_handle && <div>اینستاگرام: {r.instagram_handle}</div>}
              {r.note && <div className="whitespace-pre-wrap">یادداشت کاربر: {r.note}</div>}
              {r.suggested_tags.length > 0 && <div>تگ‌های پیشنهادی: {r.suggested_tags.join("، ")}</div>}
              <div>تجربه‌ی شخصی کاربر: {r.user_has_experience ? "بله" : "خیر"}</div>
              {r.admin_note && <div className="text-ink-400">یادداشت ادمین: {r.admin_note}</div>}
            </div>
          </ModerationCard>
        ))}
      </div>

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title={modal ? ACTION_LABELS[modal.action] : ""}
        footer={
          <>
            <Button
              variant={modal?.action === "approve" ? "secondary" : "primary"}
              loading={busy === modal?.row.id}
              onClick={submit}
              disabled={
                (noteRequired && note.trim().length < 1) ||
                (modal?.action === "duplicate" && !dupId.trim())
              }
            >
              تأیید
            </Button>
            <Button variant="ghost" onClick={() => setModal(null)}>
              انصراف
            </Button>
          </>
        }
      >
        {modal?.action === "duplicate" && (
          <Field label="شناسه وندور تکراری (UUID)" required>
            <Input value={dupId} onChange={(e) => setDupId(e.target.value)} placeholder="vendor id" />
          </Field>
        )}
        <Field
          label="یادداشت ادمین"
          required={noteRequired}
          hint={
            modal?.action === "approve"
              ? "اختیاری. وندور با وضعیت فعال ساخته می‌شود و +۲۵ اعتبار به کاربر می‌رسد."
              : undefined
          }
        >
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
        </Field>
      </Modal>
    </div>
  );
}
