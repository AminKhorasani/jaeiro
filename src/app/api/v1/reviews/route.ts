import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { createReviewSchema } from "@/lib/validation";
import { toPublicUser } from "@/lib/serializers";
import { track } from "@/lib/analytics";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const user = await requireUser();
    const body = createReviewSchema.parse(await req.json());

    const vendor = await prisma.vendor.findFirst({
      where: { id: body.vendor_id, deleted_at: null },
      select: { id: true },
    });
    if (!vendor) throw Errors.notFound("این جا پیدا نشد.");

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

    const reviews = await prisma.review.findMany({
      where: { vendor_id: vendorId, status: "approved", deleted_at: null },
      include: {
        author: true,
        tags: { include: { tag: { select: { slug: true, name_fa: true } } } },
      },
      orderBy: { created_at: "desc" },
    });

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
    });
  });
}
