import type { Metadata } from "next";
import Link from "next/link";
import { Icon } from "@/components/ui/Icon";
import { HeroCover } from "@/components/layout/HeroCover";
import { vendorCover } from "@/lib/art";
import { notFound } from "next/navigation";
import { buttonClasses } from "@/components/ui/Button";
import { Tag, StatusPill } from "@/components/ui/Tag";
import { RatingStars } from "@/components/ui/Rating";
import { EmptyState } from "@/components/ui/states";
import { EventCard } from "@/components/cards/EventCard";
import { ReviewCard } from "@/components/cards/ReviewCard";
import { VendorActions } from "@/components/actions/VendorActions";
import { ShareButton } from "@/components/actions/ShareButton";
import { ReportButton } from "@/components/actions/ReportButton";
import { getVendorBySlug, getVendorExperienceSummary } from "@/server/queries";
import { ExperienceGlance } from "@/components/vendor/ExperienceGlance";
import { findActiveReview } from "@/server/reviews";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { vendorTypeLabels, vendorTypeEmoji, priceRangeLabels, vendorStatusLabels } from "@/lib/labels";
import { formatToman, toFaDigits } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const vendor = await getVendorBySlug(slug);
  if (!vendor || vendor.deleted_at) return { title: "جا پیدا نشد" };
  const typeLabel = vendorTypeLabels[vendor.vendor_type] ?? vendor.vendor_type;
  const where = [typeLabel, vendor.neighborhood].filter(Boolean).join(" در ");
  const description =
    vendor.description?.slice(0, 160) ||
    `${vendor.name} — ${where}. تجربه‌های واقعی کاربران جایی‌رو رو ببین و تجربه‌ت رو ثبت کن.`;
  const image = vendor.hero_media?.url ?? undefined;
  return {
    title: vendor.name,
    description,
    openGraph: {
      title: vendor.name,
      description,
      type: "website",
      images: image ? [{ url: image }] : undefined,
    },
  };
}

/** Reviews rendered before the "show all" link appears. */
const REVIEWS_PAGE_SIZE = 20;

export default async function VendorPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const { slug } = await params;
  const showAllReviews = (await searchParams).reviews === "all";
  const vendor = await getVendorBySlug(slug);
  if (!vendor || vendor.deleted_at) notFound();

  const user = await getCurrentUser();

  // Per-user vendor state + approved reviews (with the viewer's votes).
  const [savedVendor, vendorActions, summary, reviews] = await Promise.all([
    user ? prisma.savedVendor.findUnique({ where: { user_id_vendor_id: { user_id: user.id, vendor_id: vendor.id } } }) : null,
    user ? prisma.userVendorAction.findMany({ where: { user_id: user.id, vendor_id: vendor.id } }) : [],
    getVendorExperienceSummary(vendor.id),
    prisma.review.findMany({
      where: { vendor_id: vendor.id, status: "approved", deleted_at: null },
      include: {
        author: { select: { id: true, display_name: true, reputation_score: true } },
        tags: { include: { tag: { select: { name_fa: true } } } },
        votes: user ? { where: { user_id: user.id }, select: { vote_type: true } } : false,
      },
      orderBy: [{ helpful_votes_count: "desc" }, { created_at: "desc" }],
      // Cap the first page: a popular vendor should not ship hundreds of reviews
      // in one server-rendered payload. `?reviews=all` loads the rest.
      ...(showAllReviews ? {} : { take: REVIEWS_PAGE_SIZE }),
    }),
  ]);

  const actionTypes = new Set(vendorActions.map((a) => a.action_type));
  const initialActions = {
    saved: Boolean(savedVendor),
    want_to_go: actionTypes.has("want_to_go"),
    visited: actionTypes.has("visited"),
  };

  const rating = Number(vendor.avg_rating);
  const typeLabel = vendorTypeLabels[vendor.vendor_type] ?? vendor.vendor_type;
  const lat = vendor.latitude != null ? Number(vendor.latitude) : null;
  const lng = vendor.longitude != null ? Number(vendor.longitude) : null;
  const directionsHref =
    lat != null && lng != null
      ? `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`
      : null;
  const isClosed = vendor.status === "closed";
  const tags = vendor.tags.map((vt) => vt.tag).filter(Boolean);
  const cover = vendorCover({
    slug: vendor.slug,
    image: vendor.hero_media?.url,
    vendor_type: vendor.vendor_type,
    tags: tags.map((t) => t.name_fa),
  });
  const reviewSlug = `/vendors/${vendor.slug}/review`;
  // A user has at most one active review per vendor, so the CTA becomes "edit" once
  // they have written one — the review page itself doubles as the edit form.
  const myReview = user ? await findActiveReview(user.id, vendor.id) : null;
  const reviewCtaLabel = myReview ? "ویرایش تجربه‌ی من" : "ثبت تجربه";

  // JSON-LD: pick a schema.org type from the vendor type.
  const ldType = vendor.vendor_type === "cafe" ? "CafeOrCoffeeShop" : "Restaurant";
  const jsonLd: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": ldType,
    name: vendor.name,
    ...(vendor.description ? { description: vendor.description } : {}),
    ...(vendor.hero_media?.url ? { image: vendor.hero_media.url } : {}),
    ...(vendor.address || vendor.neighborhood
      ? {
          address: {
            "@type": "PostalAddress",
            streetAddress: vendor.address ?? undefined,
            addressLocality: vendor.neighborhood ?? "تهران",
            addressRegion: "تهران",
            addressCountry: "IR",
          },
        }
      : {}),
    ...(lat != null && lng != null ? { geo: { "@type": "GeoCoordinates", latitude: lat, longitude: lng } } : {}),
    ...(vendor.reviews_count > 0
      ? {
          aggregateRating: {
            "@type": "AggregateRating",
            ratingValue: rating.toFixed(1),
            reviewCount: vendor.reviews_count,
            bestRating: 5,
            worstRating: 1,
          },
        }
      : {}),
  };

  return (
    <div className="pb-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      {/* HERO */}
      <HeroCover cover={cover} alt={vendor.name}>
          <div className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-surface/90 px-2.5 py-0.5 text-xs font-semibold text-ink-800 backdrop-blur">
              {vendorTypeEmoji[vendor.vendor_type]} {typeLabel}
            </span>
            {isClosed && <StatusPill tone="danger">{vendorStatusLabels.closed}</StatusPill>}
          </div>
          <h1 className="mt-2 text-2xl font-black text-white drop-shadow sm:text-4xl">{vendor.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-white/90">
            <span className="rounded-full bg-surface/90 px-2.5 py-1 backdrop-blur">
              <RatingStars value={rating} count={vendor.reviews_count} size="sm" />
            </span>
            {(vendor.neighborhood || vendor.address) && (
              <span className="inline-flex items-center gap-1 drop-shadow">
                <Icon name="pin" className="size-4" />
                {vendor.neighborhood ?? vendor.address}
              </span>
            )}
            {vendor.price_range && <span className="drop-shadow">· {priceRangeLabels[vendor.price_range]}</span>}
          </div>
      </HeroCover>

      <div className="container-app -mt-1 space-y-8 py-6">
        {isClosed && (
          <div className="rounded-xl border border-red-200 bg-red-50 dark:border-red-900/50 dark:bg-red-950/40 px-4 py-3 text-sm font-medium text-danger">
            ⚠️ این مکان تعطیل شده. اطلاعات ممکنه به‌روز نباشه.
          </div>
        )}

        {/* ACTION BAR */}
        <section className="card space-y-3 p-4">
          {!isClosed && <VendorActions vendorId={vendor.id} initial={initialActions} />}
          <div className="flex flex-wrap items-center gap-2">
            {directionsHref && (
              <a
                href={directionsHref}
                target="_blank"
                rel="noreferrer"
                className="chip border-ink-200 px-3 py-2 text-sm text-ink-700 hover:border-brand-300 hover:text-brand-700"
              >
                <Icon name="compass" className="size-4" />
                مسیریابی
              </a>
            )}
            <ShareButton title={vendor.name} />
            <ReportButton entityType="vendor" entityId={vendor.id} />
            <Link href={reviewSlug} className={buttonClasses("primary", "md", "ms-auto")}>
              <Icon name="pen" className="size-[18px]" />
              {reviewCtaLabel}
            </Link>
          </div>
        </section>

        <ExperienceGlance summary={summary} />

        <div className="grid gap-8 lg:grid-cols-3">
          {/* MAIN COLUMN */}
          <div className="space-y-8 lg:col-span-2">
            {tags.length > 0 && (
              <section>
                <div className="flex flex-wrap gap-2">
                  {tags.map((t) => (
                    <Tag key={t.id}>{t.name_fa}</Tag>
                  ))}
                </div>
              </section>
            )}

            {vendor.description && (
              <section>
                <h2 className="mb-2 text-lg font-extrabold text-ink-900">درباره این‌جا</h2>
                <p className="whitespace-pre-line leading-8 text-ink-700">{vendor.description}</p>
              </section>
            )}

            {vendor.menu_items.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg font-extrabold text-ink-900">منو</h2>
                <ul className="divide-y divide-ink-100 overflow-hidden rounded-xl border border-ink-100 bg-surface">
                  {vendor.menu_items.map((item) => (
                    <li key={item.id} className="flex items-start justify-between gap-3 p-3.5">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-ink-800">{item.name}</span>
                          {item.is_signature && <StatusPill tone="brand">ویژه</StatusPill>}
                        </div>
                        {item.description && <p className="mt-0.5 text-sm text-ink-500">{item.description}</p>}
                      </div>
                      {item.price != null && (
                        <span className="shrink-0 text-sm font-semibold text-ink-700 tnum">
                          {formatToman(Number(item.price))}
                        </span>
                      )}
                    </li>
                  ))}
                </ul>
              </section>
            )}

            {vendor.events.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg font-extrabold text-ink-900">ایونت‌های این‌جا</h2>
                <div className="grid gap-4 sm:grid-cols-2">
                  {vendor.events.map((e) => (
                    <EventCard
                      key={e.id}
                      event={{
                        slug: e.slug,
                        title: e.title,
                        event_type: e.event_type,
                        start_time: e.start_time,
                        image: e.cover_media?.url ?? null,
                        vendor: { name: vendor.name, slug: vendor.slug },
                        interested_count: e.interested_count,
                        going_count: e.going_count,
                      }}
                    />
                  ))}
                </div>
              </section>
            )}

            {vendor.collections.length > 0 && (
              <section>
                <h2 className="mb-3 text-lg font-extrabold text-ink-900">توی این کالکشن‌ها هست</h2>
                <div className="flex flex-wrap gap-2">
                  {vendor.collections.map((cv) => (
                    <Link
                      key={cv.id}
                      href={`/collections/${cv.collection.slug}`}
                      className="chip border-ink-200 px-3 py-1.5 text-sm text-ink-700 hover:border-brand-300 hover:text-brand-700"
                    >
                      <Icon name="collection" className="size-4 text-brand-600" />
                      {cv.collection.title}
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* REVIEWS */}
            <section>
              <div className="mb-3 flex items-end justify-between gap-3">
                <h2 className="text-lg font-extrabold text-ink-900">
                  تجربه‌ها {vendor.reviews_count > 0 && <span className="text-ink-400">({toFaDigits(vendor.reviews_count)})</span>}
                </h2>
                <Link href={reviewSlug} className="shrink-0 text-sm font-semibold text-brand-600 hover:text-brand-700">
                  {myReview ? "ویرایش تجربه‌ی من ←" : "ثبت تجربه ←"}
                </Link>
              </div>
              {reviews.length === 0 ? (
                <EmptyState
                  icon="✍️"
                  title="هنوز کسی این‌جا تجربه ثبت نکرده"
                  description="اولین نفری باش که تجربه‌ش رو با بقیه به اشتراک می‌ذاره."
                  action={
                    <Link href={reviewSlug} className={buttonClasses("primary", "md")}>
                      ثبت اولین تجربه
                    </Link>
                  }
                />
              ) : (
                <div className="space-y-4">
                  {reviews.map((r) => (
                    <ReviewCard
                      key={r.id}
                      review={{
                        id: r.id,
                        rating: r.rating,
                        experience_type: r.experience_type,
                        text: r.text,
                        status: r.status,
                        created_at: r.created_at,
                        helpful_votes_count: r.helpful_votes_count,
                        not_helpful_votes_count: r.not_helpful_votes_count,
                        author: r.author,
                        tags: r.tags.map((t) => t.tag.name_fa),
                        my_vote: Array.isArray(r.votes) && r.votes.length > 0 ? r.votes[0].vote_type : null,
                        can_vote: Boolean(user) && r.user_id !== user?.id,
                      }}
                    />
                  ))}

                  {!showAllReviews && vendor.reviews_count > REVIEWS_PAGE_SIZE && (
                    <div className="pt-2 text-center">
                      <Link
                        href={`/vendors/${vendor.slug}?reviews=all`}
                        className={buttonClasses("outline", "md")}
                        scroll={false}
                      >
                        نمایش همه‌ی {toFaDigits(vendor.reviews_count)} تجربه
                      </Link>
                    </div>
                  )}
                </div>
              )}
            </section>
          </div>

          {/* SIDE COLUMN */}
          <aside className="space-y-4 lg:sticky lg:top-20 lg:self-start">
            <div className="card space-y-3 p-4">
              <h3 className="font-bold text-ink-900">اطلاعات</h3>
              {vendor.address && (
                <div className="text-sm">
                  <div className="text-ink-400">آدرس</div>
                  <div className="text-ink-700">{vendor.address}</div>
                </div>
              )}
              {vendor.neighborhood && (
                <div className="text-sm">
                  <div className="text-ink-400">محله</div>
                  <div className="text-ink-700">{vendor.neighborhood}</div>
                </div>
              )}
              {vendor.phone && (
                <div className="text-sm">
                  <div className="text-ink-400">تماس</div>
                  <a href={`tel:${vendor.phone}`} className="text-brand-600 tnum">
                    {toFaDigits(vendor.phone)}
                  </a>
                </div>
              )}
              {vendor.instagram_handle && (
                <div className="text-sm">
                  <div className="text-ink-400">اینستاگرام</div>
                  <a
                    href={`https://instagram.com/${vendor.instagram_handle.replace(/^@/, "")}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-brand-600"
                  >
                    @{vendor.instagram_handle.replace(/^@/, "")}
                  </a>
                </div>
              )}
              {directionsHref && (
                <a href={directionsHref} target="_blank" rel="noreferrer" className={buttonClasses("outline", "md", "w-full")}>
                  <Icon name="compass" className="size-[18px] text-brand-600" />
                  مسیریابی با گوگل‌مپ
                </a>
              )}
            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
