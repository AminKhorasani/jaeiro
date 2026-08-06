import { NextRequest } from "next/server";
import { handle, ok, Errors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { vendorSubmissionSchema } from "@/lib/validation";
import { track } from "@/lib/analytics";

export async function POST(req: NextRequest) {
  return handle(async () => {
    const user = await requireUser();
    const body = vendorSubmissionSchema.parse(await req.json());

    // Anti-spam: at most 10 submissions per user per rolling 24h.
    const dayAgo = new Date(Date.now() - 24 * 3600_000);
    const recent = await prisma.vendorSubmission.count({
      where: { submitted_by: user.id, created_at: { gte: dayAgo } },
    });
    if (recent >= 10) {
      throw Errors.rateLimited("امروز تعداد زیادی مکان ثبت کرده‌ای. فردا دوباره امتحان کن.");
    }

    const submission = await prisma.vendorSubmission.create({
      data: {
        submitted_by: user.id,
        name: body.name,
        vendor_type: body.vendor_type,
        address: body.address ?? undefined,
        neighborhood: body.neighborhood ?? undefined,
        latitude: body.latitude ?? undefined,
        longitude: body.longitude ?? undefined,
        phone: body.phone ?? undefined,
        website: body.website ?? undefined,
        instagram_handle: body.instagram_handle ?? undefined,
        note: body.note ?? undefined,
        suggested_tags: body.suggested_tags,
        user_has_experience: body.user_has_experience,
      },
    });

    await track("vendor_submission_submitted", {
      userId: user.id,
      properties: { vendor_type: body.vendor_type },
    });
    return ok(submission);
  });
}

export async function GET() {
  return handle(async () => {
    const user = await requireUser();
    const submissions = await prisma.vendorSubmission.findMany({
      where: { submitted_by: user.id },
      orderBy: { created_at: "desc" },
    });
    return ok({ submissions });
  });
}
