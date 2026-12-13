"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { Field, Textarea, Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { StatusPill, statusTone } from "@/components/ui/Tag";
import { ModerationCard } from "@/components/admin/ModerationCard";
import { api } from "@/lib/client/api";
import { reportReasonLabels, reportEntityLabels, reportStatusLabels, labelOr } from "@/lib/labels";
import { timeAgoFa } from "@/lib/format";

export type AdminReportRow = {
  id: string;
  entity_type: string;
  entity_id: string;
  reason: string;
  details: string | null;
  status: string;
  is_valid: boolean | null;
  resolution_note: string | null;
  reporter: string;
  created_at: string;
};

const STATUSES = ["open", "in_progress", "resolved", "dismissed"] as const;

/** Best-effort admin deep link for the reported entity. */
function entityHref(type: string, id: string): string | null {
  switch (type) {
    case "vendor":
      return `/admin/vendors/${id}`;
    case "event":
      return `/admin/events/${id}`;
    case "collection":
      return `/admin/collections/${id}`;
    case "review":
      return `/admin/reviews`;
    default:
      return null;
  }
}

export function ReportsModeration({
  rows,
  status,
  counts,
}: {
  rows: AdminReportRow[];
  status: string;
  counts: Record<string, number>;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = React.useState(false);
  const [modal, setModal] = React.useState<AdminReportRow | null>(null);
  const [newStatus, setNewStatus] = React.useState<string>("resolved");
  const [isValid, setIsValid] = React.useState<string>("");
  const [note, setNote] = React.useState("");

  function open(r: AdminReportRow) {
    setModal(r);
    setNewStatus(r.status === "open" ? "in_progress" : r.status);
    setIsValid(r.is_valid == null ? "" : r.is_valid ? "true" : "false");
    setNote(r.resolution_note || "");
  }

  async function submit() {
    if (!modal) return;
    setBusy(true);
    try {
      await api.patch(`/admin/reports/${modal.id}`, {
        status: newStatus,
        is_valid: isValid === "" ? null : isValid === "true",
        resolution_note: note || null,
      });
      toast.show("انجام شد.", "success");
      setModal(null);
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-extrabold text-ink-900">گزارش‌ها</h1>

      <Tabs
        value={status}
        onChange={(k) => router.push(`/admin/reports?status=${k}`)}
        tabs={STATUSES.map((s) => ({ key: s, label: reportStatusLabels[s], count: counts[s] }))}
      />

      <div className="space-y-3">
        {rows.length === 0 && (
          <div className="rounded-lg border border-dashed border-ink-200 bg-surface px-6 py-10 text-center text-sm text-ink-500">
            گزارشی در این وضعیت نیست.
          </div>
        )}
        {rows.map((r) => {
          const href = entityHref(r.entity_type, r.entity_id);
          return (
            <ModerationCard
              key={r.id}
              title={
                <span className="flex flex-wrap items-center gap-2">
                  {labelOr(reportReasonLabels, r.reason)}
                  <StatusPill tone={statusTone(r.status)}>
                    {labelOr(reportStatusLabels, r.status)}
                  </StatusPill>
                  {r.is_valid === true && <StatusPill tone="success">معتبر</StatusPill>}
                  {r.is_valid === false && <StatusPill tone="danger">نامعتبر</StatusPill>}
                </span>
              }
              subtitle={
                <>
                  {labelOr(reportEntityLabels, r.entity_type)}{" "}
                  {href ? (
                    <a href={href} className="text-brand-600 hover:underline" dir="ltr">
                      #{r.entity_id.slice(0, 8)}
                    </a>
                  ) : (
                    <span dir="ltr">#{r.entity_id.slice(0, 8)}</span>
                  )}{" "}
                  · گزارش‌دهنده: {r.reporter}
                </>
              }
              meta={<span>{timeAgoFa(r.created_at)}</span>}
              actions={
                <Button size="sm" variant="outline" onClick={() => open(r)}>
                  بررسی / تغییر وضعیت
                </Button>
              }
            >
              {r.details && <p className="whitespace-pre-wrap text-ink-700">{r.details}</p>}
              {r.resolution_note && <p className="mt-2 text-xs text-ink-400">یادداشت: {r.resolution_note}</p>}
            </ModerationCard>
          );
        })}
      </div>

      <Modal
        open={!!modal}
        onClose={() => setModal(null)}
        title="رسیدگی به گزارش"
        footer={
          <>
            <Button loading={busy} onClick={submit}>
              ذخیره
            </Button>
            <Button variant="ghost" onClick={() => setModal(null)}>
              انصراف
            </Button>
          </>
        }
      >
        <Field label="وضعیت">
          <Select value={newStatus} onChange={(e) => setNewStatus(e.target.value)}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>
                {reportStatusLabels[s]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="اعتبار گزارش" hint="اگر گزارش حل‌شده و معتبر باشد، +۵ اعتبار به گزارش‌دهنده می‌رسد.">
          <Select value={isValid} onChange={(e) => setIsValid(e.target.value)}>
            <option value="">نامشخص</option>
            <option value="true">معتبر</option>
            <option value="false">نامعتبر</option>
          </Select>
        </Field>
        <Field label="یادداشت رسیدگی">
          <Textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} />
        </Field>
      </Modal>
    </div>
  );
}
