import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { reportSchema } from "@/lib/validation";
import { track } from "@/lib/analytics";
import { enforceLimit, hoursAgo, LIMITS } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const user = await requireUser();
    const body = reportSchema.parse(await req.json());

    await enforceLimit({
      count: () =>
        prisma.report.count({ where: { reporter_id: user.id, created_at: { gte: hoursAgo(24) } } }),
      max: LIMITS.reportsPerDay,
      message: "امروز تعداد زیادی گزارش ثبت کرده‌ای. فردا دوباره امتحان کن.",
    });

    // Verify the reported entity exists.
    let exists = false;
    switch (body.entity_type) {
      case "vendor":
        exists = !!(await prisma.vendor.findFirst({ where: { id: body.entity_id, deleted_at: null }, select: { id: true } }));
        break;
      case "review":
        exists = !!(await prisma.review.findFirst({ where: { id: body.entity_id, deleted_at: null }, select: { id: true } }));
        break;
      case "event":
        exists = !!(await prisma.event.findFirst({ where: { id: body.entity_id, deleted_at: null }, select: { id: true } }));
        break;
      case "collection":
        exists = !!(await prisma.collection.findFirst({ where: { id: body.entity_id, deleted_at: null }, select: { id: true } }));
        break;
      case "tag":
        exists = !!(await prisma.tag.findUnique({ where: { id: body.entity_id }, select: { id: true } }));
        break;
    }
    if (!exists) throw Errors.notFound("موردی که گزارش دادی پیدا نشد.");

    const report = await prisma.report.create({
      data: {
        reporter_id: user.id,
        entity_type: body.entity_type,
        entity_id: body.entity_id,
        reason: body.reason,
        details: body.details ?? undefined,
      },
    });

    await track("report_submitted", {
      userId: user.id,
      properties: { entity_type: body.entity_type, reason: body.reason },
    });
    return ok(report);
  });
}
