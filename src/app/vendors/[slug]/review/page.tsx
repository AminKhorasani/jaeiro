import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getVendorBySlug } from "@/server/queries";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { findActiveReview } from "@/server/reviews";
import { ReviewForm } from "./ReviewForm";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const vendor = await getVendorBySlug(slug);
  return { title: vendor ? `ثبت تجربه — ${vendor.name}` : "ثبت تجربه" };
}

export default async function ReviewPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const vendor = await getVendorBySlug(slug);
  if (!vendor || vendor.deleted_at) notFound();

  const user = await getCurrentUser();
  if (!user) redirect(`/login?next=/vendors/${slug}/review`);

  const [sentimentTags, active] = await Promise.all([
    prisma.tag.findMany({
      where: { category: "review_sentiment", is_active: true },
      select: { id: true, name_fa: true },
      orderBy: { usage_count: "desc" },
    }),
    // One active review per vendor (docs/12 Q-2): if the user already has one,
    // this page becomes the edit form for it rather than creating a duplicate.
    findActiveReview(user.id, vendor.id),
  ]);

  const existing = active
    ? await prisma.review.findUnique({
        where: { id: active.id },
        include: { tags: { select: { tag_id: true } } },
      })
    : null;

  return (
    <div className="container-app max-w-2xl py-6">
      <ReviewForm
        vendorId={vendor.id}
        vendorSlug={vendor.slug}
        vendorName={vendor.name}
        tags={sentimentTags}
        existing={
          existing
            ? {
                id: existing.id,
                status: existing.status,
                experience_type: existing.experience_type,
                rating: existing.rating,
                food_rating: existing.food_rating,
                value_rating: existing.value_rating,
                atmosphere_rating: existing.atmosphere_rating,
                service_rating: existing.service_rating,
                text: existing.text,
                tag_ids: existing.tags.map((t) => t.tag_id),
              }
            : null
        }
      />
    </div>
  );
}
