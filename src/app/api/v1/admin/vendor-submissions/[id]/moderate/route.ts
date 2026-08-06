import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { handle, ok, Errors } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { submissionModerationSchema } from "@/lib/validation";
import { audit } from "@/lib/audit";
import { appendLedger, recomputeUserScore, evaluateBadges, REP } from "@/lib/reputation";
import { slugify, uniqueSlug } from "@/lib/slug";
import { track } from "@/lib/analytics";

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const admin = await requireAdmin();
    const { id } = await params;
    const body = submissionModerationSchema.parse(await req.json());

    const sub = await prisma.vendorSubmission.findUnique({ where: { id } });
    if (!sub) throw Errors.notFound("درخواست پیدا نشد.");

    if ((body.action === "reject" || body.action === "needs_more_info") && !body.admin_note) {
      throw Errors.badRequest("یادداشت ادمین الزامی است.");
    }
    if (body.action === "duplicate" && !body.duplicate_of_vendor_id) {
      throw Errors.badRequest("وندور تکراری را مشخص کن.");
    }

    const before = { status: sub.status, admin_note: sub.admin_note };
    let createdVendorId: string | null = null;
    let granted = false;

    const updated = await prisma.$transaction(async (tx) => {
      if (body.action === "approve") {
        const slug = await uniqueSlug(
          slugify(sub.name),
          async (s) => !!(await tx.vendor.findUnique({ where: { slug: s }, select: { id: true } })),
        );
        const vendor = await tx.vendor.create({
          data: {
            slug,
            name: sub.name,
            vendor_type: sub.vendor_type,
            status: "active",
            address: sub.address,
            neighborhood: sub.neighborhood,
            latitude: sub.latitude,
            longitude: sub.longitude,
            phone: sub.phone,
            instagram_handle: sub.instagram_handle,
            created_by: sub.submitted_by,
          },
        });
        createdVendorId = vendor.id;

        const s = await tx.vendorSubmission.update({
          where: { id },
          data: {
            status: "approved",
            created_vendor_id: vendor.id,
            reviewed_by: admin.id,
            reviewed_at: new Date(),
            admin_note: body.admin_note ?? undefined,
          },
        });

        if (sub.status !== "approved") {
          await tx.user.update({
            where: { id: sub.submitted_by },
            data: { approved_submissions_count: { increment: 1 } },
          });
          await appendLedger(tx, {
            userId: sub.submitted_by,
            sourceType: "submission_approved",
            sourceId: sub.id,
            delta: REP.submissionApproved,
            reason: "درخواست وندور تأیید شد",
            createdBy: admin.id,
          });
          await recomputeUserScore(tx, sub.submitted_by);
          granted = true;
        }
        return s;
      }

      const statusMap = {
        reject: "rejected",
        duplicate: "duplicate",
        needs_more_info: "needs_more_info",
      } as const;

      return tx.vendorSubmission.update({
        where: { id },
        data: {
          status: statusMap[body.action],
          admin_note: body.admin_note ?? undefined,
          ...(body.action === "duplicate"
            ? { duplicate_of_vendor_id: body.duplicate_of_vendor_id }
            : {}),
          reviewed_by: admin.id,
          reviewed_at: new Date(),
        },
      });
    });

    await audit(prisma, {
      adminId: admin.id,
      action: `vendor_submission.${body.action}`,
      entityType: "vendor_submission",
      entityId: sub.id,
      before,
      after: { status: updated.status, created_vendor_id: createdVendorId },
      note: body.admin_note ?? null,
    });

    if (granted) {
      await evaluateBadges(sub.submitted_by);
      await track("vendor_submission_approved", {
        userId: sub.submitted_by,
        properties: { submission_id: sub.id },
      });
    }

    return ok(updated);
  });
}
