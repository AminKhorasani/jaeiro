"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Tabs } from "@/components/ui/Tabs";
import { Modal } from "@/components/ui/Modal";
import { Field, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { StatusPill, statusTone } from "@/components/ui/Tag";
import { ModerationCard } from "@/components/admin/ModerationCard";
import { api } from "@/lib/client/api";
import { experienceTypeLabels, reviewStatusLabels, labelOr } from "@/lib/labels";
import { timeAgoFa, toFaDigits, formatRating } from "@/lib/format";

export type AdminReviewRow = {
  id: string;
  status: string;
  author: string;
  author_reputation: number;
  vendor: string;
  experience_type: string;
  rating: number;
  food_rating: number | null;
  value_rating: number | null;
  atmosphere_rating: number | null;
  service_rating: number | null;
  text: string | null;
  tags: string[];
  helpful_votes_count: number;
  not_helpful_votes_count: number;
  rejection_reason: string | null;
  created_at: string;
};

const STATUSES = ["pending", "approved", "rejected", "flagged"] as const;

export function ReviewsModeration({
  rows,
  status,
  counts,
}: {
  rows: AdminReviewRow[];
  status: string;
  counts: Record<string, number>;
}) {
  const router = useRouter();
  const toast = useToast();
  const [busy, setBusy] = React.useState<string | null>(null);
  const [rejectFor, setRejectFor] = React.useState<AdminReviewRow | null>(null);
  const [reason, setReason] = React.useState("");
  const [recalcBusy, setRecalcBusy] = React.useState(false);

  async function moderate(id: string, action: string, rejection_reason?: string) {
    setBusy(id + action);
    try {
      await api.post(`/admin/reviews/${id}/moderate`, { action, rejection_reason });
      toast.show("انجام شد.", "success");
      setRejectFor(null);
      setReason("");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setBusy(null);
    }
  }

  async function recalcAll() {
    setRecalcBusy(true);
    try {
      await api.post("/admin/reputation/recalc");
      toast.show("محاسبه‌ی مجدد اعتبار همه‌ی کاربران انجام شد.", "success");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setRecalcBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-ink-900">ریویوها</h1>
        <Button variant="outline" size="sm" loading={recalcBusy} onClick={recalcAll}>
          ↻ محاسبه مجدد اعتبار همه
        </Button>
      </div>

      <Tabs
        value={status}
        onChange={(k) => router.push(`/admin/reviews?status=${k}`)}
        tabs={STATUSES.map((s) => ({ key: s, label: reviewStatusLabels[s], count: counts[s] }))}
      />

      <div className="space-y-3">
        {rows.length === 0 && (
          <div className="rounded-lg border border-dashed border-ink-200 bg-surface px-6 py-10 text-center text-sm text-ink-500">
            ریویویی در این وضعیت نیست.
          </div>
        )}
        {rows.map((r) => (
          <ModerationCard
            key={r.id}
            title={
              <span className="flex flex-wrap items-center gap-2">
                {r.vendor}
                <StatusPill tone={statusTone(r.status)}>{labelOr(reviewStatusLabels, r.status)}</StatusPill>
              </span>
            }
            subtitle={
              <>
                {r.author} (اعتبار {toFaDigits(r.author_reputation)}) ·{" "}
                {labelOr(experienceTypeLabels, r.experience_type)}
              </>
            }
            meta={
              <>
                <span>⭐ {formatRating(r.rating)}</span>
                <span>👍 {toFaDigits(r.helpful_votes_count)}</span>
                <span>👎 {toFaDigits(r.not_helpful_votes_count)}</span>
                <span>{timeAgoFa(r.created_at)}</span>
              </>
            }
            actions={
              <>
                <Button
                  size="sm"
                  variant="secondary"
                  loading={busy === r.id + "approve"}
                  disabled={r.status === "approved"}
                  onClick={() => moderate(r.id, "approve")}
                >
                  ✓ تأیید
                </Button>
                <Button
                  size="sm"
                  variant="danger"
                  loading={busy === r.id + "reject"}
                  onClick={() => {
                    setRejectFor(r);
                    setReason(r.rejection_reason || "");
                  }}
                >
                  ✗ رد
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  loading={busy === r.id + "flag"}
                  disabled={r.status === "flagged"}
                  onClick={() => moderate(r.id, "flag")}
                >
                  🚩 نشان‌دار
                </Button>
              </>
            }
          >
            {r.text && <p className="whitespace-pre-wrap leading-6 text-ink-700">{r.text}</p>}
            {r.tags.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {r.tags.map((t) => (
                  <span key={t} className="rounded-full bg-ink-100 px-2 py-0.5 text-xs text-ink-600">
                    {t}
                  </span>
                ))}
              </div>
            )}
            {r.rejection_reason && r.status === "rejected" && (
              <p className="mt-2 text-xs text-danger">دلیل رد: {r.rejection_reason}</p>
            )}
          </ModerationCard>
        ))}
      </div>

      <Modal
        open={!!rejectFor}
        onClose={() => setRejectFor(null)}
        title="رد ریویو"
        footer={
          <>
            <Button
              variant="danger"
              loading={busy === (rejectFor?.id || "") + "reject"}
              onClick={() => rejectFor && moderate(rejectFor.id, "reject", reason)}
              disabled={reason.trim().length < 2}
            >
              رد کن
            </Button>
            <Button variant="ghost" onClick={() => setRejectFor(null)}>
              انصراف
            </Button>
          </>
        }
      >
        <Field label="دلیل رد" required hint="این دلیل برای کاربر ثبت می‌شود.">
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} />
        </Field>
      </Modal>
    </div>
  );
}
