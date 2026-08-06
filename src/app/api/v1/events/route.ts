import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { handle, ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  return handle(async () => {
    const type = req.nextUrl.searchParams.get("type");
    const where: Prisma.EventWhereInput = {
      status: "active",
      end_time: { gte: new Date() },
      deleted_at: null,
    };
    if (type) where.event_type = type as Prisma.EventWhereInput["event_type"];

    const events = await prisma.event.findMany({
      where,
      include: {
        cover_media: { select: { url: true } },
        vendor: { select: { name: true, slug: true } },
      },
      orderBy: { start_time: "asc" },
    });

    return ok({
      events: events.map((e) => ({
        id: e.id,
        slug: e.slug,
        title: e.title,
        event_type: e.event_type,
        description: e.description,
        start_time: e.start_time,
        end_time: e.end_time,
        location_text: e.location_text,
        price: e.price != null ? Number(e.price) : null,
        reservation_required: e.reservation_required,
        image: e.cover_media?.url ?? null,
        vendor: e.vendor,
        interested_count: e.interested_count,
        going_count: e.going_count,
        went_count: e.went_count,
      })),
    });
  });
}
