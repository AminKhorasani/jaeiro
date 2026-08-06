import { NextRequest } from "next/server";
import { z } from "zod";
import { handle, ok, Errors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { track } from "@/lib/analytics";

const bodySchema = z.object({
  action_type: z.enum(["want_to_go", "visited"]),
  on: z.boolean(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const { action_type, on } = bodySchema.parse(await req.json());

    const vendor = await prisma.vendor.findFirst({ where: { id, deleted_at: null }, select: { id: true } });
    if (!vendor) throw Errors.notFound("این جا پیدا نشد.");

    if (on) {
      await prisma.userVendorAction.upsert({
        where: { user_id_vendor_id_action_type: { user_id: user.id, vendor_id: id, action_type } },
        create: { user_id: user.id, vendor_id: id, action_type },
        update: {},
      });
    } else {
      await prisma.userVendorAction.deleteMany({ where: { user_id: user.id, vendor_id: id, action_type } });
    }

    const count = await prisma.userVendorAction.count({ where: { vendor_id: id, action_type } });
    await prisma.vendor.update({
      where: { id },
      data: action_type === "want_to_go" ? { want_to_go_count: count } : { visited_count: count },
    });

    await track(action_type === "want_to_go" ? "vendor_want_to_go" : "vendor_visited_clicked", {
      userId: user.id,
      properties: { vendor_id: id, on },
    });
    return ok({ action_type, on });
  });
}
