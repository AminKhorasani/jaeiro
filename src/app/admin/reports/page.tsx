import { prisma } from "@/lib/prisma";
import { ReportsModeration, type AdminReportRow } from "./ReportsModeration";

export const dynamic = "force-dynamic";

const STATUSES = ["open", "in_progress", "resolved", "dismissed"] as const;

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp.status || "")
    ? (sp.status as (typeof STATUSES)[number])
    : "open";

  const [reports, counts] = await Promise.all([
    prisma.report.findMany({
      where: { status },
      orderBy: { created_at: "asc" },
      take: 100,
      include: { reporter: { select: { display_name: true } } },
    }),
    Promise.all(STATUSES.map((s) => prisma.report.count({ where: { status: s } }))),
  ]);

  const rows: AdminReportRow[] = reports.map((r) => ({
    id: r.id,
    entity_type: r.entity_type,
    entity_id: r.entity_id,
    reason: r.reason,
    details: r.details,
    status: r.status,
    is_valid: r.is_valid,
    resolution_note: r.resolution_note,
    reporter: r.reporter.display_name || "بی‌نام",
    created_at: r.created_at.toISOString(),
  }));

  const countMap = Object.fromEntries(STATUSES.map((s, i) => [s, counts[i]])) as Record<string, number>;

  return <ReportsModeration rows={rows} status={status} counts={countMap} />;
}
