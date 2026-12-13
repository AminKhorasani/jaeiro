import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { StatCard } from "@/components/admin/StatCard";
import { AdminTable, type Column } from "@/components/admin/AdminTable";
import { experienceTypeLabels, labelOr } from "@/lib/labels";
import { timeAgoFa, toFaDigits } from "@/lib/format";

export const dynamic = "force-dynamic";

type PendingReviewRow = {
  id: string;
  author: string;
  vendor: string;
  experience_type: string;
  created_at: Date;
};

export default async function AdminDashboardPage() {
  const since7d = new Date(Date.now() - 7 * 24 * 3600 * 1000);
  const now = new Date();

  const [
    totalUsers,
    pendingReviews,
    pendingSubmissions,
    activeEvents,
    openReports,
    reviews7d,
    recentUsers,
    pendingReviewList,
  ] = await Promise.all([
    prisma.user.count({ where: { deleted_at: null } }),
    prisma.review.count({ where: { status: "pending" } }),
    prisma.vendorSubmission.count({ where: { status: "pending" } }),
    prisma.event.count({ where: { status: "active", end_time: { gte: now }, deleted_at: null } }),
    prisma.report.count({ where: { status: "open" } }),
    prisma.review.count({ where: { created_at: { gte: since7d } } }),
    prisma.user.findMany({
      where: { deleted_at: null },
      orderBy: { created_at: "desc" },
      take: 5,
      select: { id: true, display_name: true, reputation_score: true, created_at: true },
    }),
    prisma.review.findMany({
      where: { status: "pending" },
      orderBy: { created_at: "asc" },
      take: 5,
      select: {
        id: true,
        experience_type: true,
        created_at: true,
        author: { select: { display_name: true } },
        vendor: { select: { name: true } },
      },
    }),
  ]);

  const reviewRows: PendingReviewRow[] = pendingReviewList.map((r) => ({
    id: r.id,
    author: r.author.display_name || "بی‌نام",
    vendor: r.vendor.name,
    experience_type: r.experience_type,
    created_at: r.created_at,
  }));

  const reviewCols: Column<PendingReviewRow>[] = [
    { key: "author", header: "کاربر", render: (r) => r.author },
    { key: "vendor", header: "وندور", render: (r) => r.vendor },
    {
      key: "exp",
      header: "نوع تجربه",
      render: (r) => labelOr(experienceTypeLabels, r.experience_type),
    },
    { key: "time", header: "زمان", render: (r) => timeAgoFa(r.created_at) },
  ];

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-extrabold text-ink-900">داشبورد</h1>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        <StatCard label="کاربران" value={totalUsers} icon="👥" href="/admin/users" />
        <StatCard label="ریویوهای در انتظار" value={pendingReviews} icon="📝" href="/admin/reviews" alert />
        <StatCard
          label="درخواست وندورها"
          value={pendingSubmissions}
          icon="📥"
          href="/admin/vendor-submissions"
          alert
        />
        <StatCard label="ایونت‌های فعال" value={activeEvents} icon="📅" href="/admin/events" />
        <StatCard label="گزارش‌های باز" value={openReports} icon="🚩" href="/admin/reports" alert />
        <StatCard label="ریویوهای ۷ روز اخیر" value={reviews7d} icon="🆕" />
      </div>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-ink-800">ریویوهای در انتظار تأیید</h2>
          <Link href="/admin/reviews" className="text-sm text-brand-600 hover:underline">
            مشاهده‌ی همه ›
          </Link>
        </div>
        <AdminTable
          columns={reviewCols}
          rows={reviewRows}
          rowKey={(r) => r.id}
          emptyLabel="صف ریویوها خالی است 🎉"
          actions={(r) => (
            <Link href="/admin/reviews" className="text-sm text-brand-600 hover:underline">
              بررسی ›
            </Link>
          )}
        />
      </section>

      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-bold text-ink-800">کاربران جدید</h2>
          <Link href="/admin/users" className="text-sm text-brand-600 hover:underline">
            مشاهده‌ی همه ›
          </Link>
        </div>
        <div className="rounded-lg border border-ink-100 bg-surface divide-y divide-ink-50">
          {recentUsers.map((u) => (
            <Link
              key={u.id}
              href={`/admin/users/${u.id}`}
              className="flex items-center justify-between px-4 py-2.5 text-sm hover:bg-ink-50/50"
            >
              <span className="font-medium text-ink-800">{u.display_name || "بی‌نام"}</span>
              <span className="flex items-center gap-3 text-ink-400">
                <span>امتیاز {toFaDigits(u.reputation_score)}</span>
                <span>{timeAgoFa(u.created_at)}</span>
              </span>
            </Link>
          ))}
          {recentUsers.length === 0 && (
            <div className="px-4 py-6 text-center text-sm text-ink-400">کاربری نیست.</div>
          )}
        </div>
      </section>
    </div>
  );
}
