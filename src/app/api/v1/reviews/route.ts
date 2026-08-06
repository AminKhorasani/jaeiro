import { NextRequest } from "next/server";
import { ApiError, handle, ok, Errors, parsePagination } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createReviewSchema } from "@/lib/validation";
import { toPublicUser } from "@/lib/serializers";
import { findActiveReview } from "@/server/reviews";
import { enforceLimit, hoursAgo, LIMITS } from "@/lib/rate-limit";
import { track } from "@/lib/analytics";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const user = await requireUser();
    const body = createReviewSchema.parse(await req.json());

    await enforceLimit({
      count: () =>
        prisma.review.count({ where: { user_id: user.id, created_at: { gte: hoursAgo(24) } } }),
      max: LIMITS.reviewsPerDay,
      message: "امروز تعداد زیادی تجربه ثبت کرده‌ای. فردا دوباره سر بزن.",
    });

    const vendor = await prisma.vendor.findFirst({
      where: { id: body.vendor_id, deleted_at: null },
      select: { id: true },
    });
    if (!vendor) throw Errors.notFound("این جا پیدا نشد.");

    // One active review per (user, vendor) — docs/12 Q-2. Without this, a user could
    // post the same review repeatedly and farm +10 reputation on each approval.
    // `rejected` / `deleted` reviews free the slot. A partial unique index in the
    // database backs this up if two requests race.
    const existing = await findActiveReview(user.id, body.vendor_id);
    if (existing) {
      throw new ApiError(
        "REVIEW_EXISTS",
        "قبلاً برای این‌جا تجربه ثبت کرده‌ای. می‌تونی همون رو ویرایش کنی.",
        409,
        { review_id: existing.id, status: existing.status },
      );
    }

    const review = await prisma.review.create({
      data: {
        vendor_id: body.vendor_id,
        user_id: user.id,
        rating: body.rating,
        food_rating: body.food_rating ?? undefined,
        value_rating: body.value_rating ?? undefined,
        atmosphere_rating: body.atmosphere_rating ?? undefined,
        service_rating: body.service_rating ?? undefined,
        experience_type: body.experience_type,
        text: body.text ?? undefined,
        visited_at: body.visited_at ? new Date(body.visited_at) : undefined,
        tags: {
          create: body.tag_ids.map((tag_id) => ({ tag_id })),
        },
      },
      include: { tags: { include: { tag: true } } },
    });

    await track("review_submitted", {
      userId: user.id,
      properties: { vendor_id: body.vendor_id, experience_type: body.experience_type, rating: body.rating },
    });
    return ok(review);
  });
}

export async function GET(req: NextRequest) {
  return handle(async () => {
    const vendorId = req.nextUrl.searchParams.get("vendor_id");
    if (!vendorId) throw Errors.badRequest("vendor_id الزامی است.");
    const { page, pageSize, skip, take } = parsePagination(req.nextUrl.searchParams);

    const where = { vendor_id: vendorId, status: "approved" as const, deleted_at: null };
    const [reviews, total] = await Promise.all([
      prisma.review.findMany({
        where,
        include: {
          author: true,
          tags: { include: { tag: { select: { slug: true, name_fa: true } } } },
        },
        orderBy: { created_at: "desc" },
        skip,
        take,
      }),
      prisma.review.count({ where }),
    ]);

    return ok({
      reviews: reviews.map((r) => ({
        id: r.id,
        rating: r.rating,
        food_rating: r.food_rating,
        value_rating: r.value_rating,
        atmosphere_rating: r.atmosphere_rating,
        service_rating: r.service_rating,
        experience_type: r.experience_type,
        text: r.text,
        helpful_votes_count: r.helpful_votes_count,
        not_helpful_votes_count: r.not_helpful_votes_count,
        visited_at: r.visited_at,
        created_at: r.created_at,
        author: toPublicUser(r.author),
        tags: r.tags.map((t) => ({ slug: t.tag.slug, name_fa: t.tag.name_fa })),
      })),
    }, { page, pageSize, total });
  });
}
