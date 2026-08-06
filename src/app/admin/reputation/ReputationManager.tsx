"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { AdminTable, type Column } from "@/components/admin/AdminTable";
import { api } from "@/lib/client/api";
import { toFaDigits } from "@/lib/format";

export type RepUserRow = {
  id: string;
  display_name: string;
  reputation_score: number;
  reputation_rank: number | null;
  approved_reviews_count: number;
  approved_submissions_count: number;
  valid_reports_count: number;
};

export function ReputationManager({ rows, isSuperAdmin }: { rows: RepUserRow[]; isSuperAdmin: boolean }) {
  const router = useRouter();
  const toast = useToast();
  const [recalcAllBusy, setRecalcAllBusy] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);
  const [adjustFor, setAdjustFor] = React.useState<RepUserRow | null>(null);
  const [delta, setDelta] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [adjustBusy, setAdjustBusy] = React.useState(false);

  async function recalcAll() {
    setRecalcAllBusy(true);
    try {
      const res = await api.post<{ users: number }>("/admin/reputation/recalc");
      toast.show(`اعتبار ${toFaDigits(res.users)} کاربر محاسبه شد.`, "success");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setRecalcAllBusy(false);
    }
  }

  async function recalcUser(id: string) {
    setBusyId(id);
    try {
      await api.post(`/admin/reputation/${id}/recalc`);
      toast.show("محاسبه شد.", "success");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setBusyId(null);
    }
  }

  async function adjust() {
    if (!adjustFor) return;
    setAdjustBusy(true);
    try {
      await api.post(`/admin/reputation/${adjustFor.id}/adjust`, {
        delta: Number(delta),
        reason,
      });
      toast.show("تنظیم انجام شد.", "success");
      setAdjustFor(null);
      setDelta("");
      setReason("");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setAdjustBusy(false);
    }
  }

  const columns: Column<RepUserRow>[] = [
    { key: "rank", header: "رتبه", render: (u) => (u.reputation_rank ? `#${toFaDigits(u.reputation_rank)}` : "—") },
    {
      key: "name",
      header: "کاربر",
      render: (u) => (
        <Link href={`/admin/users/${u.id}`} className="font-semibold text-brand-600 hover:underline">
          {u.display_name}
        </Link>
      ),
    },
    { key: "score", header: "امتیاز", render: (u) => <span className="font-bold">{toFaDigits(u.reputation_score)}</span> },
    {
      key: "breakdown",
      header: "تفکیک",
      render: (u) => (
        <span className="text-xs text-ink-400">
          ریویو {toFaDigits(u.approved_reviews_count)} · درخواست {toFaDigits(u.approved_submissions_count)} · گزارش{" "}
          {toFaDigits(u.valid_reports_count)}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-ink-900">اعتبار</h1>
        <Button variant="outline" size="sm" loading={recalcAllBusy} onClick={recalcAll}>
          ↻ محاسبه مجدد همه
        </Button>
      </div>

      <AdminTable
        columns={columns}
        rows={rows}
        rowKey={(u) => u.id}
        emptyLabel="کاربری نیست."
        actions={(u) => (
          <div className="flex flex-wrap gap-2">
            <button
              className="text-sm text-brand-600 hover:underline disabled:opacity-50"
              disabled={busyId === u.id}
              onClick={() => recalcUser(u.id)}
            >
              محاسبه مجدد
            </button>
            {isSuperAdmin && (
              <button
                className="text-sm text-ink-600 hover:underline"
                onClick={() => {
                  setAdjustFor(u);
                  setDelta("");
                  setReason("");
                }}
              >
                تنظیم دستی
              </button>
            )}
          </div>
        )}
      />

      <Modal
        open={!!adjustFor}
        onClose={() => setAdjustFor(null)}
        title={`تنظیم دستی اعتبار — ${adjustFor?.display_name ?? ""}`}
        footer={
          <>
            <Button
              loading={adjustBusy}
              onClick={adjust}
              disabled={!delta || Number.isNaN(Number(delta)) || reason.trim().length < 2}
            >
              ثبت
            </Button>
            <Button variant="ghost" onClick={() => setAdjustFor(null)}>
              انصراف
            </Button>
          </>
        }
      >
        <Field label="میزان تغییر (دلتا)" required hint="مثبت یا منفی، مثلاً ۵ یا ۵-">
          <Input value={delta} onChange={(e) => setDelta(e.target.value)} inputMode="numeric" dir="ltr" />
        </Field>
        <Field label="دلیل" required>
          <Textarea value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} />
        </Field>
      </Modal>
    </div>
  );
}
