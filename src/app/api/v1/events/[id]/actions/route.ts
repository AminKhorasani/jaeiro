import { NextRequest } from "next/server";
import { z } from "zod";
import { handle, ok, Errors } from "@/lib/api";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { track } from "@/lib/analytics";

const bodySchema = z.object({
  action_type: z.enum(["interested", "going", "went"]),
  on: z.boolean(),
});

export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return handle(async () => {
    const user = await requireUser();
    const { id } = await params;
    const { action_type, on } = bodySchema.parse(await req.json());

    const event = await prisma.event.findFirst({ where: { id, deleted_at: null }, select: { id: true } });
    if (!event) throw Errors.notFound("این رویداد پیدا نشد.");

    if (on) {
      // A single current action per (user, event): upsert sets the chosen type.
      await prisma.eventUserAction.upsert({
        where: { user_id_event_id: { user_id: user.id, event_id: id } },
        create: { user_id: user.id, event_id: id, action_type },
        update: { action_type },
      });
    } else {
      await prisma.eventUserAction.deleteMany({ where: { user_id: user.id, event_id: id } });
    }

    const [interested, going, went] = await Promise.all([
      prisma.eventUserAction.count({ where: { event_id: id, action_type: "interested" } }),
      prisma.eventUserAction.count({ where: { event_id: id, action_type: "going" } }),
      prisma.eventUserAction.count({ where: { event_id: id, action_type: "went" } }),
    ]);
    await prisma.event.update({
      where: { id },
      data: { interested_count: interested, going_count: going, went_count: went },
    });

    if (action_type === "going") {
      await track("event_going", { userId: user.id, properties: { event_id: id, on } });
    } else if (action_type === "interested") {
      await track("event_interested", { userId: user.id, properties: { event_id: id, on } });
    }

    return ok({ action_type, on });
  });
}
