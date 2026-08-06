import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getVendorBySlug } from "@/server/queries";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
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

  const sentimentTags = await prisma.tag.findMany({
    where: { category: "review_sentiment", is_active: true },
    select: { id: true, name_fa: true },
    orderBy: { usage_count: "desc" },
  });

  return (
    <div className="container-app max-w-2xl py-6">
      <ReviewForm
        vendorId={vendor.id}
        vendorSlug={vendor.slug}
        vendorName={vendor.name}
        tags={sentimentTags}
      />
    </div>
  );
}
