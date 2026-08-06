import { NextRequest } from "next/server";
import { z } from "zod";
import { handle, ok, Errors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { track } from "@/lib/analytics";

const bodySchema = z.object({ on: z.boolean() });

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const { on } = bodySchema.parse(await req.json());

    const vendor = await prisma.vendor.findFirst({ where: { id, deleted_at: null }, select: { id: true } });
    if (!vendor) throw Errors.notFound("این جا پیدا نشد.");

    if (on) {
      await prisma.savedVendor.upsert({
        where: { user_id_vendor_id: { user_id: user.id, vendor_id: id } },
        create: { user_id: user.id, vendor_id: id },
        update: {},
      });
    } else {
      await prisma.savedVendor.deleteMany({ where: { user_id: user.id, vendor_id: id } });
    }

    const saves_count = await prisma.savedVendor.count({ where: { vendor_id: id } });
    await prisma.vendor.update({ where: { id }, data: { saves_count } });

    await track("vendor_saved", { userId: user.id, properties: { vendor_id: id, on } });
    return ok({ saved: on });
  });
}
