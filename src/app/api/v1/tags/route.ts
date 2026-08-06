import { NextRequest } from "next/server";
import { Prisma } from "@prisma/client";
import { handle, ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  return handle(async () => {
    const category = req.nextUrl.searchParams.get("category");
    const where: Prisma.TagWhereInput = { is_active: true };
    if (category) where.category = category as Prisma.TagWhereInput["category"];
    const tags = await prisma.tag.findMany({
      where,
      orderBy: [{ category: "asc" }, { usage_count: "desc" }, { name_fa: "asc" }],
    });
    return ok({ tags });
  });
}
