import { prisma } from "@/lib/prisma";
import { TagsManager, type TagRow } from "./TagsManager";

export const dynamic = "force-dynamic";

export default async function AdminTagsPage() {
  const tags = await prisma.tag.findMany({
    orderBy: [{ category: "asc" }, { name_fa: "asc" }],
    select: {
      id: true,
      slug: true,
      name_fa: true,
      category: true,
      icon: true,
      is_active: true,
      usage_count: true,
    },
  });

  return <TagsManager tags={tags as TagRow[]} />;
}
