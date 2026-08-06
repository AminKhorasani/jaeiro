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

    const collection = await prisma.collection.findFirst({
      where: { id, deleted_at: null },
      select: { id: true },
    });
    if (!collection) throw Errors.notFound("این کالکشن پیدا نشد.");

    if (on) {
      await prisma.savedCollection.upsert({
        where: { user_id_collection_id: { user_id: user.id, collection_id: id } },
        create: { user_id: user.id, collection_id: id },
        update: {},
      });
    } else {
      await prisma.savedCollection.deleteMany({ where: { user_id: user.id, collection_id: id } });
    }

    const saves_count = await prisma.savedCollection.count({ where: { collection_id: id } });
    await prisma.collection.update({ where: { id }, data: { saves_count } });

    await track("collection_saved", { userId: user.id, properties: { collection_id: id, on } });
    return ok({ saved: on });
  });
}
