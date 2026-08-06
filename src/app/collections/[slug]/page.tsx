import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { VendorCard } from "@/components/cards/VendorCard";
import { EmptyState } from "@/components/ui/states";
import { ShareButton } from "@/components/actions/ShareButton";
import { SaveCollectionButton } from "@/components/actions/SaveCollectionButton";
import { vendorCardInclude, mapVendorCard } from "@/server/queries";
import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import { toFaDigits } from "@/lib/format";

export const dynamic = "force-dynamic";

async function getCollection(slug: string) {
  return prisma.collection.findFirst({
    where: { slug, deleted_at: null },
    include: {
      cover_media: { select: { url: true } },
      vendors: {
        where: { vendor: { deleted_at: null, status: "active" } },
        include: { vendor: { include: vendorCardInclude } },
        orderBy: { sort_order: "asc" },
      },
    },
  });
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) return { title: "کالکشن پیدا نشد" };
  const description = collection.description?.slice(0, 160) || `${collection.title} — مجموعه‌ای دست‌چین‌شده در جایی‌رو.`;
  return {
    title: collection.title,
    description,
    openGraph: {
      title: collection.title,
      description,
      type: "website",
      images: collection.cover_media?.url ? [{ url: collection.cover_media.url }] : undefined,
    },
  };
}

export default async function CollectionPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const collection = await getCollection(slug);
  if (!collection) notFound();

  const user = await getCurrentUser();
  const saved = user
    ? Boolean(
        await prisma.savedCollection.findUnique({
          where: { user_id_collection_id: { user_id: user.id, collection_id: collection.id } },
        }),
      )
    : false;

  const vendors = collection.vendors.map((cv) => mapVendorCard(cv.vendor));

  return (
    <div className="pb-8">
      {/* COVER */}
      <section className="relative aspect-[16/9] w-full overflow-hidden bg-ink-100 sm:aspect-[21/9]">
        {collection.cover_media?.url ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={collection.cover_media.url} alt={collection.title} className="size-full object-cover" />
        ) : (
          <div className="size-full bg-gradient-to-br from-brand-400 to-brand-600" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/20 to-transparent" />
        <div className="container-app absolute inset-x-0 bottom-0 pb-5 text-white">
          <h1 className="text-2xl font-extrabold drop-shadow sm:text-4xl">{collection.title}</h1>
          <p className="mt-1 text-sm text-white/85">{toFaDigits(collection.vendors_count)} جا</p>
        </div>
      </section>

      <div className="container-app space-y-6 py-6">
        {collection.description && <p className="leading-8 text-ink-700">{collection.description}</p>}

        <div className="flex flex-wrap items-center gap-2">
          <SaveCollectionButton collectionId={collection.id} initialSaved={saved} />
          <ShareButton title={collection.title} />
        </div>

        {vendors.length === 0 ? (
          <EmptyState icon="📚" title="هنوز جایی به این کالکشن اضافه نشده" description="به‌زودی جاهای این مجموعه این‌جا ظاهر می‌شن." />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {vendors.map((v) => (
              <VendorCard key={v.slug} vendor={v} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
