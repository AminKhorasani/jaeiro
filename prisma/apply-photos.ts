/**
 * Point existing vendors / events / collections at the self-hosted photos in
 * public/photos/<folder>/<slug>.jpg — WITHOUT wiping the database (unlike the seed).
 *
 * Only rows that still show an illustrated placeholder (or have no image) are touched,
 * so a real photo an admin already set is never overwritten.
 *
 * Run: npm run db:photos
 */
import { PrismaClient } from "@prisma/client";
import { existsSync } from "node:fs";
import { join } from "node:path";

const prisma = new PrismaClient();

type Folder = "vendors" | "events" | "collections";

const photoFor = (folder: Folder, slug: string) =>
  existsSync(join(process.cwd(), "public", "photos", folder, `${slug}.jpg`)) ? `/photos/${folder}/${slug}.jpg` : null;

const replaceable = (url: string | null | undefined) => !url || url.startsWith("/placeholders/");

async function main() {
  let updated = 0;

  const vendors = await prisma.vendor.findMany({ select: { id: true, slug: true, name: true, hero_media: { select: { url: true } } } });
  for (const v of vendors) {
    const url = photoFor("vendors", v.slug);
    if (!url || !replaceable(v.hero_media?.url)) continue;
    const media = await prisma.mediaAsset.create({ data: { owner_type: "vendor", owner_id: v.id, url, alt: v.name } });
    await prisma.vendor.update({ where: { id: v.id }, data: { hero_media_id: media.id } });
    updated++;
  }

  const events = await prisma.event.findMany({ select: { id: true, slug: true, title: true, cover_media: { select: { url: true } } } });
  for (const e of events) {
    const url = photoFor("events", e.slug);
    if (!url || !replaceable(e.cover_media?.url)) continue;
    const media = await prisma.mediaAsset.create({ data: { owner_type: "event", owner_id: e.id, url, alt: e.title } });
    await prisma.event.update({ where: { id: e.id }, data: { cover_media_id: media.id } });
    updated++;
  }

  const collections = await prisma.collection.findMany({ select: { id: true, slug: true, title: true, cover_media: { select: { url: true } } } });
  for (const c of collections) {
    const url = photoFor("collections", c.slug);
    if (!url || !replaceable(c.cover_media?.url)) continue;
    const media = await prisma.mediaAsset.create({ data: { owner_type: "collection", owner_id: c.id, url, alt: c.title } });
    await prisma.collection.update({ where: { id: c.id }, data: { cover_media_id: media.id } });
    updated++;
  }

  console.log(`[photos] ${updated} rows now use self-hosted photos.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
