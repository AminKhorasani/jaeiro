import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Prisma } from "@prisma/client";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { mapVendorCard, vendorCardInclude } from "@/server/queries";
import { Avatar } from "@/components/ui/Avatar";
import { StatusPill, statusTone } from "@/components/ui/Tag";
import { buttonClasses } from "@/components/ui/Button";
import { userStatusLabels } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";
import type { ReviewCardData } from "@/components/cards/ReviewCard";
import type { VendorCardData } from "@/components/cards/VendorCard";
import { ProfileTabs, type ProfileSubmission } from "./ProfileTabs";
import { LogoutButton } from "./LogoutButton";

export const metadata: Metadata = { title: "پروفایل من" };
export const dynamic = "force-dynamic";

type VendorCardPayload = Prisma.VendorGetPayload<{ include: typeof vendorCardInclude }>;
type ReviewWithVendor = Prisma.ReviewGetPayload<{
  include: { vendor: { select: { name: true; slug: true } }; tags: { include: { tag: { select: { name_fa: true } } } } };
}>;
type SavedWithVendor = Prisma.SavedVendorGetPayload<{ include: { vendor: { include: typeof vendorCardInclude } } }>;
type ActionWithVendor = Prisma.UserVendorActionGetPayload<{ include: { vendor: { include: typeof vendorCardInclude } } }>;
type BadgeWithBadge = Prisma.UserBadgeGetPayload<{ include: { badge: true } }>;

export default async function ProfilePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/profile");

  const [reviews, badges, saved, wantToGo, visited, submissions] = await Promise.all([
    // My reviews — any status.
    prisma.review.findMany({
      where: { user_id: user.id, deleted_at: null },
      include: { vendor: { select: { name: true, slug: true } }, tags: { include: { tag: { select: { name_fa: true } } } } },
      orderBy: { created_at: "desc" },
    }),
    prisma.userBadge.findMany({
      where: { user_id: user.id },
      include: { badge: true },
      orderBy: { awarded_at: "desc" },
    }),
    prisma.savedVendor.findMany({
      where: { user_id: user.id, vendor: { deleted_at: null } },
      include: { vendor: { include: vendorCardInclude } },
      orderBy: { created_at: "desc" },
    }),
    prisma.userVendorAction.findMany({
      where: { user_id: user.id, action_type: "want_to_go", vendor: { deleted_at: null } },
      include: { vendor: { include: vendorCardInclude } },
      orderBy: { created_at: "desc" },
    }),
    prisma.userVendorAction.findMany({
      where: { user_id: user.id, action_type: "visited", vendor: { deleted_at: null } },
      include: { vendor: { include: vendorCardInclude } },
      orderBy: { created_at: "desc" },
    }),
    prisma.vendorSubmission.findMany({
      where: { submitted_by: user.id },
      orderBy: { created_at: "desc" },
    }),
  ]);

  const myReviews: ReviewCardData[] = (reviews as ReviewWithVendor[]).map((r) => ({
    id: r.id,
    rating: r.rating,
    experience_type: r.experience_type,
    text: r.text ? `${r.text}\n\n— درباره «${r.vendor.name}»` : `درباره «${r.vendor.name}»`,
    status: r.status,
    created_at: r.created_at,
    helpful_votes_count: r.helpful_votes_count,
    not_helpful_votes_count: r.not_helpful_votes_count,
    author: { id: user.id, display_name: user.display_name },
    tags: r.tags.map((t: { tag: { name_fa: string } }) => t.tag.name_fa),
    can_vote: false,
  }));

  const savedVendors: VendorCardData[] = (saved as SavedWithVendor[]).map((s) => mapVendorCard(s.vendor as VendorCardPayload));
  const wantVendors: VendorCardData[] = (wantToGo as ActionWithVendor[]).map((a) => mapVendorCard(a.vendor as VendorCardPayload));
  const visitedVendors: VendorCardData[] = (visited as ActionWithVendor[]).map((a) => mapVendorCard(a.vendor as VendorCardPayload));
  const mySubmissions: ProfileSubmission[] = (submissions as Prisma.VendorSubmissionGetPayload<object>[]).map((s) => ({
    id: s.id,
    name: s.name,
    vendor_type: s.vendor_type,
    neighborhood: s.neighborhood,
    status: s.status,
    created_at: s.created_at.toISOString(),
    created_vendor_slug: null,
  }));

  return (
    <div className="container-app max-w-3xl py-6">
      {/* Header */}
      <div className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-start gap-4">
          <Avatar name={user.display_name} size={72} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-extrabold text-ink-900">
                {user.display_name ?? "کاربر جایی‌رو"}
              </h1>
              <StatusPill tone={statusTone(user.status)}>
                {userStatusLabels[user.status] ?? user.status}
              </StatusPill>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-500">
              {user.city && <span>{user.city === "tehran" ? "تهران" : user.city}</span>}
              {user.phone_number && (
                <span dir="ltr" className="text-xs text-ink-400 tnum">
                  {toFaDigits(user.phone_number)}
                </span>
              )}
            </div>
            {user.bio && <p className="mt-2 text-sm leading-6 text-ink-600">{user.bio}</p>}
          </div>
          <div className="flex items-center gap-2">
            <Link href="/profile/edit" className={buttonClasses("outline", "sm")}>
              ویرایش پروفایل
            </Link>
            <LogoutButton />
          </div>
        </div>

        {/* Stats */}
        <div className="mt-5 grid grid-cols-3 gap-3 text-center">
          <Stat value={user.reputation_score} label="امتیاز اعتبار" />
          <Stat value={user.reputation_rank ? `#${toFaDigits(user.reputation_rank)}` : "—"} label="رتبه" raw />
          <Stat value={user.helpful_votes_received} label="رأی مفید" />
        </div>

        {/* Profile completion */}
        <div className="mt-5">
          <div className="mb-1.5 flex items-center justify-between text-sm">
            <span className="font-semibold text-ink-700">تکمیل پروفایل</span>
            <span className="text-ink-500 tnum">{toFaDigits(user.profile_completion)}٪</span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-ink-100">
            <div
              className="h-full rounded-full bg-leaf-500 transition-all"
              style={{ width: `${user.profile_completion}%` }}
            />
          </div>
        </div>

        {/* Badges */}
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

      {/* Tabs */}
      <div className="mt-6">
        <ProfileTabs
          reviews={myReviews}
          saved={savedVendors}
          wantToGo={wantVendors}
          visited={visitedVendors}
          submissions={mySubmissions}
        />
      </div>
    </div>
  );
}

function Stat({ value, label, raw }: { value: number | string; label: string; raw?: boolean }) {
  return (
    <div className="rounded-lg bg-ink-50 py-3">
      <div className="text-lg font-extrabold text-ink-900 tnum">
        {raw ? value : toFaDigits(value)}
      </div>
      <div className="mt-0.5 text-xs text-ink-500">{label}</div>
    </div>
  );
}
