import { handle, ok } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export async function GET() {
  return handle(async () => {
    const collections = await prisma.collection.findMany({
      where: { is_public: true, deleted_at: null },
      include: { cover_media: { select: { url: true } } },
      orderBy: [{ is_featured: "desc" }, { sort_order: "asc" }],
    });

    return ok({
      collections: collections.map((c) => ({
        id: c.id,
        slug: c.slug,
        title: c.title,
        description: c.description,
        is_featured: c.is_featured,
        vendors_count: c.vendors_count,
        saves_count: c.saves_count,
        image: c.cover_media?.url ?? null,
      })),
    });
  });
}
