import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { AdminTable, type Column } from "@/components/admin/AdminTable";
import { StatusPill, statusTone } from "@/components/ui/Tag";
import { buttonClasses } from "@/components/ui/Button";
import { eventTypeLabels, eventStatusLabels, labelOr } from "@/lib/labels";
import { formatJalaliTime } from "@/lib/format";

export const dynamic = "force-dynamic";

type EventRow = {
  id: string;
  title: string;
  event_type: string;
  vendor: string | null;
  start_time: string;
  end_time: string | null;
  status: string;
};

export default async function AdminEventsPage() {
  const events = await prisma.event.findMany({
    where: { deleted_at: null },
    orderBy: { start_time: "desc" },
    take: 100,
    include: { vendor: { select: { name: true } } },
  });

  const rows: EventRow[] = events.map((e) => ({
    id: e.id,
    title: e.title,
    event_type: e.event_type,
    vendor: e.vendor?.name ?? null,
    start_time: e.start_time.toISOString(),
    end_time: e.end_time ? e.end_time.toISOString() : null,
    status: e.status,
  }));

  const columns: Column<EventRow>[] = [
    { key: "title", header: "عنوان", render: (e) => <span className="font-semibold text-ink-900">{e.title}</span> },
    { key: "type", header: "نوع", render: (e) => labelOr(eventTypeLabels, e.event_type) },
    { key: "vendor", header: "وندور", render: (e) => e.vendor || "—" },
    { key: "start", header: "شروع", render: (e) => formatJalaliTime(e.start_time) },
    { key: "end", header: "پایان", render: (e) => (e.end_time ? formatJalaliTime(e.end_time) : "—") },
    {
      key: "status",
      header: "وضعیت",
      render: (e) => <StatusPill tone={statusTone(e.status)}>{labelOr(eventStatusLabels, e.status)}</StatusPill>,
    },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-ink-900">ایونت‌ها</h1>
        <Link href="/admin/events/new" className={buttonClasses("primary", "sm")}>
          + ایونت جدید
        </Link>
      </div>

      <AdminTable
        columns={columns}
        rows={rows}
        rowKey={(e) => e.id}
        emptyLabel="ایونتی وجود ندارد."
        actions={(e) => (
          <Link href={`/admin/events/${e.id}`} className="text-sm text-brand-600 hover:underline">
            ویرایش ›
          </Link>
        )}
      />
    </div>
  );
}
