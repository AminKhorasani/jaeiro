import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { StatusPill, statusTone } from "@/components/ui/Tag";
import { UserStatusActions } from "@/components/admin/UserStatusActions";
import {
  userStatusLabels,
  roleLabels,
  reviewStatusLabels,
  submissionStatusLabels,
  labelOr,
} from "@/lib/labels";
import { toFaDigits, formatJalali, formatJalaliTime } from "@/lib/format";

export const dynamic = "force-dynamic";

const ledgerSourceLabels: Record<string, string> = {
  review_approved: "ریویو تأییدشده",
  vote_received: "رأی دریافتی",
  submission_approved: "درخواست تأییدشده",
  report_valid: "گزارش معتبر",
  manual_adjust: "تنظیم دستی",
};

export default async function AdminUserDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const me = await getCurrentUser();

  const user = await prisma.user.findUnique({
    where: { id },
    include: {
      reviews: {
        orderBy: { created_at: "desc" },
        take: 50,
        include: { vendor: { select: { name: true } } },
      },
      submissions: { orderBy: { created_at: "desc" }, take: 50 },
      ledger_entries: {
        orderBy: { created_at: "desc" },
        take: 100,
        include: { creator: { select: { display_name: true } } },
      },
    },
  });

  if (!user) notFound();

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-xl border border-ink-100 bg-surface p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="flex items-center gap-2 text-xl font-extrabold text-ink-900">
              {user.display_name || "بی‌نام"}
              <StatusPill tone={statusTone(user.status)}>{labelOr(userStatusLabels, user.status)}</StatusPill>
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              {labelOr(roleLabels, user.role)} · عضو از {formatJalali(user.created_at)} ·{" "}
              تکمیل پروفایل {toFaDigits(user.profile_completion)}٪
            </p>
          </div>
          <UserStatusActions
            userId={user.id}
            currentStatus={user.status}
            isSuperAdmin={me?.role === "super_admin"}
          />
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm md:grid-cols-4">
          <Stat label="امتیاز" value={user.reputation_score} />
          <Stat label="رتبه" value={user.reputation_rank ?? "—"} />
          <Stat label="ریویو تأییدشده" value={user.approved_reviews_count} />
          <Stat label="رأی مفید دریافتی" value={user.helpful_votes_received} />
          <Stat label="درخواست تأییدشده" value={user.approved_submissions_count} />
          <Stat label="گزارش معتبر" value={user.valid_reports_count} />
        </div>
      </div>

      {/* Reviews */}
      <section className="space-y-2">
        <h2 className="font-bold text-ink-800">ریویوها ({toFaDigits(user.reviews.length)})</h2>
        <div className="divide-y divide-ink-50 rounded-lg border border-ink-100 bg-surface">
          {user.reviews.map((r) => (
            <div key={r.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="text-ink-800">{r.vendor.name}</span>
              <span className="flex items-center gap-3 text-ink-400">
                <span>⭐ {toFaDigits(r.rating)}</span>
                <StatusPill tone={statusTone(r.status)}>{labelOr(reviewStatusLabels, r.status)}</StatusPill>
                <span>{formatJalali(r.created_at)}</span>
              </span>
            </div>
          ))}
          {user.reviews.length === 0 && <div className="px-4 py-5 text-center text-sm text-ink-400">ریویویی ندارد.</div>}
        </div>
      </section>

      {/* Submissions */}
      <section className="space-y-2">
        <h2 className="font-bold text-ink-800">درخواست وندورها ({toFaDigits(user.submissions.length)})</h2>
        <div className="divide-y divide-ink-50 rounded-lg border border-ink-100 bg-surface">
          {user.submissions.map((s) => (
            <div key={s.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
              <span className="text-ink-800">{s.name}</span>
              <span className="flex items-center gap-3 text-ink-400">
                <StatusPill tone={statusTone(s.status)}>{labelOr(submissionStatusLabels, s.status)}</StatusPill>
                <span>{formatJalali(s.created_at)}</span>
              </span>
            </div>
          ))}
          {user.submissions.length === 0 && (
            <div className="px-4 py-5 text-center text-sm text-ink-400">درخواستی ندارد.</div>
          )}
        </div>
      </section>

      {/* Reputation ledger */}
      <section className="space-y-2">
        <h2 className="font-bold text-ink-800">تاریخچه اعتبار (Ledger)</h2>
        <div className="overflow-x-auto rounded-lg border border-ink-100 bg-surface">
          <table className="w-full min-w-[560px] text-right text-sm">
            <thead>
              <tr className="border-b border-ink-100 bg-ink-50/60 text-xs text-ink-500">
                <th className="px-3 py-2 font-semibold">زمان</th>
                <th className="px-3 py-2 font-semibold">منبع</th>
                <th className="px-3 py-2 font-semibold">دلتا</th>
                <th className="px-3 py-2 font-semibold">دلیل</th>
                <th className="px-3 py-2 font-semibold">توسط</th>
              </tr>
            </thead>
            <tbody>
              {user.ledger_entries.map((l) => (
                <tr key={l.id} className="border-b border-ink-50 last:border-0">
                  <td className="px-3 py-2 text-ink-500">{formatJalaliTime(l.created_at)}</td>
                  <td className="px-3 py-2">{labelOr(ledgerSourceLabels, l.source_type)}</td>
                  <td className={"px-3 py-2 font-semibold " + (l.delta >= 0 ? "text-leaf-700" : "text-danger")}>
                    {l.delta >= 0 ? "+" : ""}
                    {toFaDigits(l.delta)}
                  </td>
                  <td className="px-3 py-2 text-ink-600">{l.reason || "—"}</td>
                  <td className="px-3 py-2 text-ink-400">{l.creator?.display_name || "سیستم"}</td>
                </tr>
              ))}
              {user.ledger_entries.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-3 py-5 text-center text-ink-400">
                    رکوردی نیست.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="rounded-lg bg-ink-50 px-3 py-2">
      <div className="text-xs text-ink-500">{label}</div>
      <div className="font-bold text-ink-900">{typeof value === "number" ? toFaDigits(value) : value}</div>
    </div>
  );
}
