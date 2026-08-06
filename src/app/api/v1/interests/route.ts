import { handle, ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  return handle(async () => {
    const interests = await prisma.interest.findMany({
      where: { is_active: true },
      orderBy: [{ category: "asc" }, { sort_order: "asc" }],
    });
    return ok({ interests });
  });
}
