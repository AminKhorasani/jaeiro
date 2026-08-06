import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { ReputationManager, type RepUserRow } from "./ReputationManager";

export const dynamic = "force-dynamic";

export default async function AdminReputationPage() {
  const me = await getCurrentUser();

  const users = await prisma.user.findMany({
    where: { deleted_at: null },
    orderBy: { reputation_score: "desc" },
    take: 100,
    select: {
      id: true,
      display_name: true,
      reputation_score: true,
      reputation_rank: true,
      approved_reviews_count: true,
      approved_submissions_count: true,
      valid_reports_count: true,
    },
  });

  const rows: RepUserRow[] = users.map((u) => ({
    id: u.id,
    display_name: u.display_name || "بی‌نام",
    reputation_score: u.reputation_score,
    reputation_rank: u.reputation_rank,
    approved_reviews_count: u.approved_reviews_count,
    approved_submissions_count: u.approved_submissions_count,
    valid_reports_count: u.valid_reports_count,
  }));

  return <ReputationManager rows={rows} isSuperAdmin={me?.role === "super_admin"} />;
}
