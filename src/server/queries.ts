import "server-only";
import { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";

/**
 * Shared read-layer used by pages (RSC) and API route handlers.
 * Centralizes includes (hero image, tags) and card mappers so the whole app is consistent.
 */

export const vendorCardInclude = {
  hero_media: { select: { url: true } },
  tags: { include: { tag: { select: { name_fa: true, slug: true } } } },
} satisfies Prisma.VendorInclude;

type VendorWithCard = Prisma.VendorGetPayload<{ include: typeof vendorCardInclude }>;

export function mapVendorCard(v: VendorWithCard) {
  return {
    slug: v.slug,
    name: v.name,
    vendor_type: v.vendor_type,
    neighborhood: v.neighborhood,
    avg_rating: Number(v.avg_rating),
    reviews_count: v.reviews_count,
    image: v.hero_media?.url ?? null,
    price_range: v.price_range,
    tags: v.tags.map((t) => t.tag.name_fa),
  };
}

export type VendorFilters = {
  type?: string;
  neighborhood?: string;
  tag?: string; // tag slug
  q?: string;
  hasActiveEvent?: boolean;
  sort?: "rating" | "recent" | "saves" | "reviews";
};

export function buildVendorWhere(f: VendorFilters): Prisma.VendorWhereInput {
  const where: Prisma.VendorWhereInput = { status: "active", deleted_at: null };
  if (f.type) where.vendor_type = f.type as Prisma.VendorWhereInput["vendor_type"];
  if (f.neighborhood) where.neighborhood = f.neighborhood;
  if (f.tag) where.tags = { some: { tag: { slug: f.tag } } };
  if (f.q) {
    // MVP search: ILIKE across the fields a person would actually type — name,
    // description, neighborhood, address, and tag names. Persian FTS (tsvector + GIN)
    // is the planned upgrade; see MIGRATION_NOTES.md §6.
    const q = f.q.trim();
    where.OR = [
      { name: { contains: q, mode: "insensitive" } },
      { description: { contains: q, mode: "insensitive" } },
      { neighborhood: { contains: q, mode: "insensitive" } },
      { address: { contains: q, mode: "insensitive" } },
      { tags: { some: { tag: { name_fa: { contains: q, mode: "insensitive" } } } } },
    ];
  }
  if (f.hasActiveEvent) where.events = { some: { status: "active", end_time: { gte: new Date() } } };
  return where;
}

function vendorOrder(sort?: VendorFilters["sort"]): Prisma.VendorOrderByWithRelationInput {
  switch (sort) {
    case "recent": return { created_at: "desc" };
    case "saves": return { saves_count: "desc" };
    case "reviews": return { reviews_count: "desc" };
    default: return { avg_rating: "desc" };
  }
}

export async function getVendors(f: VendorFilters, skip = 0, take = 24) {
  const where = buildVendorWhere(f);
  const [rows, total] = await Promise.all([
    prisma.vendor.findMany({ where, include: vendorCardInclude, orderBy: vendorOrder(f.sort), skip, take }),
    prisma.vendor.count({ where }),
  ]);
  return { items: rows.map(mapVendorCard), total };
}

/** Vendors for the map (need lat/lng). */
export async function getMapVendors(f: VendorFilters) {
  const rows = await prisma.vendor.findMany({
    where: { ...buildVendorWhere(f), latitude: { not: null }, longitude: { not: null } },
    include: { hero_media: { select: { url: true } } },
    take: 300,
  });
  return rows.map((v) => ({
    id: v.id,
    slug: v.slug,
    name: v.name,
    vendor_type: v.vendor_type,
    neighborhood: v.neighborhood,
    latitude: v.latitude ? Number(v.latitude) : null,
    longitude: v.longitude ? Number(v.longitude) : null,
    avg_rating: Number(v.avg_rating),
    reviews_count: v.reviews_count,
    image: v.hero_media?.url ?? null,
  }));
}

/**
 * Filter options for the browse page, derived from real data rather than a hardcoded
 * list, so a newly-approved vendor in a new neighborhood becomes filterable immediately.
 */
export async function getFilterFacets() {
  const [neighborhoodRows, tags] = await Promise.all([
    prisma.vendor.findMany({
      where: { status: "active", deleted_at: null, neighborhood: { not: null } },
      select: { neighborhood: true },
      distinct: ["neighborhood"],
      orderBy: { neighborhood: "asc" },
    }),
    prisma.tag.findMany({
      where: { is_active: true, category: { in: ["cuisine", "occasion", "vibe"] } },
      select: { slug: true, name_fa: true, category: true },
      orderBy: { usage_count: "desc" },
      take: 24,
    }),
  ]);

  return {
    neighborhoods: neighborhoodRows.map((r) => r.neighborhood).filter((n): n is string => Boolean(n)),
    tags,
  };
}

export async function getVendorBySlug(slug: string) {
  return prisma.vendor.findFirst({
    where: { slug, deleted_at: null },
    include: {
      hero_media: { select: { url: true } },
      tags: { include: { tag: true } },
      menu_items: { where: { is_available: true }, orderBy: { sort_order: "asc" } },
      events: { where: { status: "active", end_time: { gte: new Date() }, deleted_at: null }, include: { cover_media: { select: { url: true } } }, orderBy: { start_time: "asc" } },
      collections: { include: { collection: { select: { slug: true, title: true } } } },
    },
  });
}

export async function getFeaturedCollections(limit = 8) {
  const rows = await prisma.collection.findMany({
    where: { is_public: true, is_featured: true, deleted_at: null },
    include: { cover_media: { select: { url: true } } },
    orderBy: { sort_order: "asc" },
    take: limit,
  });
  return rows.map((c) => ({ slug: c.slug, title: c.title, description: c.description, image: c.cover_media?.url ?? null, vendors_count: c.vendors_count }));
}

export async function getActiveEvents(limit = 12) {
  const rows = await prisma.event.findMany({
    where: { status: "active", end_time: { gte: new Date() }, deleted_at: null },
    include: { cover_media: { select: { url: true } }, vendor: { select: { name: true, slug: true } } },
    orderBy: { start_time: "asc" },
    take: limit,
  });
  return rows.map((e) => ({
    slug: e.slug,
    title: e.title,
    event_type: e.event_type,
    start_time: e.start_time,
    image: e.cover_media?.url ?? null,
    vendor: e.vendor,
    interested_count: e.interested_count,
    going_count: e.going_count,
  }));
}

export async function getTrending() {
  const [mostSaved, newest, topRated, recentReviews] = await Promise.all([
    prisma.vendor.findMany({ where: { status: "active", deleted_at: null }, include: vendorCardInclude, orderBy: { saves_count: "desc" }, take: 8 }),
    prisma.vendor.findMany({ where: { status: "active", deleted_at: null }, include: vendorCardInclude, orderBy: { created_at: "desc" }, take: 8 }),
    prisma.vendor.findMany({ where: { status: "active", deleted_at: null, reviews_count: { gt: 0 } }, include: vendorCardInclude, orderBy: { avg_rating: "desc" }, take: 8 }),
    prisma.vendor.findMany({ where: { status: "active", deleted_at: null }, include: vendorCardInclude, orderBy: { reviews_count: "desc" }, take: 8 }),
  ]);
  return {
    mostSaved: mostSaved.map(mapVendorCard),
    newest: newest.map(mapVendorCard),
    topRated: topRated.map(mapVendorCard),
    mostReviewed: recentReviews.map(mapVendorCard),
  };
}

export async function getLeaderboard(period: "all" | "week" = "all", limit = 50) {
  if (period === "week") {
    const weekAgo = new Date(Date.now() - 7 * 86400000);
    const grouped = await prisma.reputationLedger.groupBy({
      by: ["user_id"],
      where: { created_at: { gte: weekAgo } },
      _sum: { delta: true },
      orderBy: { _sum: { delta: "desc" } },
      take: limit,
    });
    const users = await prisma.user.findMany({ where: { id: { in: grouped.map((g) => g.user_id) }, deleted_at: null, status: "active" } });
    const byId = new Map(users.map((u) => [u.id, u]));
    return grouped
      .map((g) => byId.get(g.user_id))
      .filter((u): u is NonNullable<typeof u> => Boolean(u))
      .map((u) => ({ id: u.id, display_name: u.display_name, reputation_score: u.reputation_score, reputation_rank: u.reputation_rank, approved_reviews_count: u.approved_reviews_count, helpful_votes_received: u.helpful_votes_received }));
  }
  const users = await prisma.user.findMany({
    where: { deleted_at: null, status: "active", role: "user" },
    orderBy: [{ reputation_score: "desc" }, { created_at: "asc" }],
    take: limit,
  });
  return users.map((u) => ({ id: u.id, display_name: u.display_name, reputation_score: u.reputation_score, reputation_rank: u.reputation_rank, approved_reviews_count: u.approved_reviews_count, helpful_votes_received: u.helpful_votes_received }));
}

export async function getActiveUsersPreview(limit = 5) {
  return getLeaderboard("all", limit);
}

/** Public, non-sensitive community counters for the home hero. */
export async function getHomeStats() {
  const [vendors, reviews, members] = await Promise.all([
    prisma.vendor.count({ where: { status: "active", deleted_at: null } }),
    prisma.review.count({ where: { status: "approved", deleted_at: null } }),
    prisma.user.count({ where: { status: "active", deleted_at: null } }),
  ]);
  return { vendors, reviews, members };
}

/** Latest approved reviews for the home activity ticker. Public fields only. */
export async function getRecentExperiences(limit = 12) {
  const rows = await prisma.review.findMany({
    where: { status: "approved", deleted_at: null, vendor: { status: "active", deleted_at: null } },
    orderBy: { created_at: "desc" },
    take: limit,
    select: {
      id: true,
      rating: true,
      experience_type: true,
      created_at: true,
      author: { select: { display_name: true } },
      vendor: { select: { name: true, slug: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    experience_type: r.experience_type as string,
    created_at: r.created_at,
    author: r.author?.display_name ?? null,
    vendor: r.vendor,
  }));
}

/**
 * "What do people come here for?" — the share of each experience type among a vendor's
 * approved reviews, plus the average of each optional sub-rating.
 */
export async function getVendorExperienceSummary(vendorId: string) {
  const where = { vendor_id: vendorId, status: "approved" as const, deleted_at: null };
  const [byType, avg] = await Promise.all([
    prisma.review.groupBy({ by: ["experience_type"], where, _count: { _all: true } }),
    prisma.review.aggregate({
      where,
      _avg: { food_rating: true, value_rating: true, atmosphere_rating: true, service_rating: true },
    }),
  ]);
  const total = byType.reduce((n, r) => n + r._count._all, 0);
  return {
    total,
    types: byType
      .map((r) => ({ type: r.experience_type as string, count: r._count._all }))
      .sort((a, b) => b.count - a.count),
    ratings: {
      food: avg._avg.food_rating,
      value: avg._avg.value_rating,
      atmosphere: avg._avg.atmosphere_rating,
      service: avg._avg.service_rating,
    },
  };
}

/**
 * Every mappable active vendor with its tag slugs, for the home map hero. The hero
 * filters client-side (mood dock + wish search), so this ships one compact list.
 */
export async function getHeroVendors(limit = 400) {
  const rows = await prisma.vendor.findMany({
    where: { status: "active", deleted_at: null, latitude: { not: null }, longitude: { not: null } },
    include: { hero_media: { select: { url: true } }, tags: { include: { tag: { select: { slug: true, name_fa: true } } } } },
    orderBy: { avg_rating: "desc" },
    take: limit,
  });
  return rows.map((v) => ({
    id: v.id,
    slug: v.slug,
    name: v.name,
    vendor_type: v.vendor_type as string,
    neighborhood: v.neighborhood,
    address: v.address,
    latitude: Number(v.latitude),
    longitude: Number(v.longitude),
    avg_rating: Number(v.avg_rating),
    reviews_count: v.reviews_count,
    price_range: v.price_range,
    image: v.hero_media?.url ?? null,
    tags: v.tags.map((t) => t.tag.slug),
    tag_names: v.tags.map((t) => t.tag.name_fa),
  }));
}
