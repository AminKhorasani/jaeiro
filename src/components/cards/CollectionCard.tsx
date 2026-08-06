import Link from "next/link";
import { toFaDigits } from "@/lib/format";

export type CollectionCardData = {
  slug: string;
  title: string;
  description?: string | null;
  image?: string | null;
  vendors_count?: number;
};

export function CollectionCard({ collection }: { collection: CollectionCardData }) {
  return (
    <Link href={`/collections/${collection.slug}`} className="group relative block overflow-hidden rounded-xl shadow-card">
      <div className="aspect-[4/3] w-full bg-ink-200">
        {collection.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={collection.image} alt={collection.title} className="size-full object-cover transition group-hover:scale-105" loading="lazy" />
        ) : (
          <div className="size-full bg-gradient-to-br from-brand-400 to-brand-600" />
        )}
      </div>
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 p-4 text-white">
        <h3 className="font-bold drop-shadow">{collection.title}</h3>
        {typeof collection.vendors_count === "number" && (
          <p className="mt-0.5 text-xs text-white/80">{toFaDigits(collection.vendors_count)} جا</p>
        )}
      </div>
    </Link>
  );
}
