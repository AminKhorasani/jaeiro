import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { toPublicUser } from "@/lib/serializers";
import { mapVendorCard, vendorCardInclude } from "@/server/queries";
import { Avatar } from "@/components/ui/Avatar";
import type { ReviewCardData } from "@/components/cards/ReviewCard";
import { toFaDigits } from "@/lib/format";
import { PublicUserTabs } from "./PublicUserTabs";

type VendorCardPayload = Prisma.VendorGetPayload<{ include: typeof vendorCardInclude }>;
type ReviewWithVendor = Prisma.ReviewGetPayload<{
  include: { vendor: { select: { name: true } }; tags: { include: { tag: { select: { name_fa: true } } } } };
}>;
type BadgeWithBadge = Prisma.UserBadgeGetPayload<{ include: { badge: true } }>;

export const dynamic = "force-dynamic";

/** Loads a public, visible user (or null). */
async function getPublicUser(id: string) {
  const user = await prisma.user.findUnique({ where: { id } });
  if (!user || user.deleted_at || user.status === "banned" || user.status === "deleted") return null;
  return user;
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const { id } = await params;
  const user = await getPublicUser(id);
  if (!user) return { title: "کاربر پیدا نشد" };
  const name = user.display_name ?? "کاربر جایی‌رو";
  return { title: name, description: `پروفایل ${name} در جایی‌رو — ریویوها و جاهایی که معرفی کرده.` };
}

export default async function PublicUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getPublicUser(id);
  if (!user) notFound();

  const pub = toPublicUser(user);

  const [badges, reviews, submittedVendors] = await Promise.all([
    prisma.userBadge.findMany({
      where: { user_id: user.id },
      include: { badge: true },
      orderBy: { awarded_at: "desc" },
    }),
    prisma.review.findMany({
      where: { user_id: user.id, status: "approved", deleted_at: null },
      include: { vendor: { select: { name: true } }, tags: { include: { tag: { select: { name_fa: true } } } } },
      orderBy: { created_at: "desc" },
      take: 30,
    }),
    // Vendors this user submitted that were approved & created.
    prisma.vendor.findMany({
      where: {
        status: "active",
        deleted_at: null,
        created_from_subs: { some: { submitted_by: user.id, status: "approved" } },
      },
      include: vendorCardInclude,
      orderBy: { created_at: "desc" },
      take: 30,
    }),
  ]);

  const reviewCards: ReviewCardData[] = (reviews as ReviewWithVendor[]).map((r) => ({
    id: r.id,
    rating: r.rating,
    experience_type: r.experience_type,
    text: r.text ? `${r.text}\n\n— درباره «${r.vendor.name}»` : `درباره «${r.vendor.name}»`,
    status: r.status,
    created_at: r.created_at,
    helpful_votes_count: r.helpful_votes_count,
    not_helpful_votes_count: r.not_helpful_votes_count,
    author: { id: pub.id, display_name: pub.display_name },
    tags: r.tags.map((t: { tag: { name_fa: string } }) => t.tag.name_fa),
    can_vote: true,
  }));

  const vendorCards = (submittedVendors as VendorCardPayload[]).map((v) => mapVendorCard(v));

  return (
    <div className="container-app max-w-3xl py-6">
      {/* Header */}
      <div className="card p-5 sm:p-6">
        <div className="flex items-start gap-4">
          <Avatar name={pub.display_name} size={72} />
          <div className="min-w-0 flex-1">
            <h1 className="text-xl font-extrabold text-ink-900">{pub.display_name ?? "کاربر جایی‌رو"}</h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 text-sm text-ink-500">
              {pub.city && <span>{pub.city === "tehran" ? "تهران" : pub.city}</span>}
              {pub.reputation_rank && <span>رتبه #{toFaDigits(pub.reputation_rank)}</span>}
            </div>
            {pub.bio && <p className="mt-2 text-sm leading-6 text-ink-600">{pub.bio}</p>}
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <Stat value={pub.reputation_score} label="امتیاز اعتبار" />
          <Stat value={pub.approved_reviews_count} label="ریویو تأییدشده" />
          <Stat value={pub.helpful_votes_received} label="رأی مفید" />
        </div>

        {badges.length > 0 && (
          <div className="mt-5 border-t border-ink-100 pt-4">
            <h2 className="mb-2.5 text-sm font-bold text-ink-700">نشان‌ها</h2>
            <div className="flex flex-wrap gap-2.5">
              {(badges as BadgeWithBadge[]).map((b) => (
                <div
                  key={b.id}
                  className="flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3 py-1 text-sm font-semibold text-brand-700"
                  title={b.badge.description ?? undefined}
                >
                  <span>{b.badge.icon ?? "🏅"}</span>
                  {b.badge.name_fa}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <div className="mt-6">
        <PublicUserTabs reviews={reviewCards} vendors={vendorCards} />
      </div>
    </div>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <div className="rounded-lg bg-ink-50 py-3">
      <div className="text-lg font-extrabold text-ink-900 tnum">{toFaDigits(value)}</div>
      <div className="mt-0.5 text-xs text-ink-500">{label}</div>
    </div>
  );
}
