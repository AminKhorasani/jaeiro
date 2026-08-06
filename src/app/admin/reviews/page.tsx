import { prisma } from "@/lib/prisma";
import { ReviewsModeration, type AdminReviewRow } from "./ReviewsModeration";

export const dynamic = "force-dynamic";

const STATUSES = ["pending", "approved", "rejected", "flagged"] as const;

export default async function AdminReviewsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const sp = await searchParams;
  const status = (STATUSES as readonly string[]).includes(sp.status || "")
    ? (sp.status as (typeof STATUSES)[number])
    : "pending";

  const [reviews, counts] = await Promise.all([
    prisma.review.findMany({
      where: { status },
      orderBy: { created_at: "asc" },
      take: 100,
      include: {
        author: { select: { display_name: true, reputation_score: true } },
        vendor: { select: { name: true } },
        tags: { include: { tag: { select: { name_fa: true } } } },
      },
    }),
    Promise.all(
      STATUSES.map((s) => prisma.review.count({ where: { status: s } })),
    ),
  ]);

  const rows: AdminReviewRow[] = reviews.map((r) => ({
    id: r.id,
    status: r.status,
    author: r.author.display_name || "بی‌نام",
    author_reputation: r.author.reputation_score,
    vendor: r.vendor.name,
    experience_type: r.experience_type,
    rating: r.rating,
    food_rating: r.food_rating,
    value_rating: r.value_rating,
    atmosphere_rating: r.atmosphere_rating,
    service_rating: r.service_rating,
    text: r.text,
    tags: r.tags.map((t) => t.tag.name_fa),
    helpful_votes_count: r.helpful_votes_count,
    not_helpful_votes_count: r.not_helpful_votes_count,
    rejection_reason: r.rejection_reason,
    created_at: r.created_at.toISOString(),
  }));

  const countMap = Object.fromEntries(STATUSES.map((s, i) => [s, counts[i]])) as Record<string, number>;

  return <ReviewsModeration rows={rows} status={status} counts={countMap} />;
}
