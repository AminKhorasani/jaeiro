import { prisma } from "@/lib/prisma";
import { SubmissionsModeration, type AdminSubmissionRow } from "./SubmissionsModeration";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "approved", "rejected", "duplicate", "needs_more_info"] as const;

export default async function AdminSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp.status || "")
    ? (sp.status as (typeof STATUSES)[number])
    : "pending";

  const [subs, counts] = await Promise.all([
    prisma.vendorSubmission.findMany({
      where: { status },
      orderBy: { created_at: "asc" },
      take: 100,
      include: { submitter: { select: { display_name: true, reputation_score: true } } },
    }),
    Promise.all(STATUSES.map((s) => prisma.vendorSubmission.count({ where: { status: s } }))),
  ]);

  const rows: AdminSubmissionRow[] = subs.map((s) => ({
    id: s.id,
    status: s.status,
    name: s.name,
    vendor_type: s.vendor_type,
    address: s.address,
    neighborhood: s.neighborhood,
    phone: s.phone,
    instagram_handle: s.instagram_handle,
    note: s.note,
    suggested_tags: s.suggested_tags,
    user_has_experience: s.user_has_experience,
    submitter: s.submitter.display_name || "بی‌نام",
    submitter_reputation: s.submitter.reputation_score,
    admin_note: s.admin_note,
    created_at: s.created_at.toISOString(),
  }));

  const countMap = Object.fromEntries(STATUSES.map((s, i) => [s, counts[i]])) as Record<string, number>;

  return <SubmissionsModeration rows={rows} status={status} counts={countMap} />;
}
