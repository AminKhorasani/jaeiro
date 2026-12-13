import Link from "next/link";
import { toFaDigits } from "@/lib/format";
import { Icon } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";
import { simpleCover } from "@/lib/art";

export type CollectionCardData = {
  slug: string;
  title: string;
  description?: string | null;
  image?: string | null;
  vendors_count?: number;
};

export function CollectionCard({ collection }: { collection: CollectionCardData }) {
  const cover = simpleCover(collection.slug, collection.image, "collection");
  return (
    <Link
      href={`/collections/${collection.slug}`}
      className="group relative block overflow-hidden rounded-3xl shadow-card ring-1 ring-ink-900/5 transition duration-300 hover:-translate-y-1 hover:shadow-pop"
    >
      <div className={cn("aspect-[4/3] w-full", cover.tint)}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cover.src}
          alt={cover.illustrated ? "" : collection.title}
          className={cn(
            "size-full object-cover transition duration-500 ease-brand",
            cover.illustrated ? "-translate-y-3 group-hover:-translate-y-4 group-hover:scale-110" : "group-hover:scale-[1.06]",
          )}
          loading="lazy"
        />
      </div>
      {/* warm espresso scrim keeps the title legible over photos and light illustrations alike */}
      <div className="absolute inset-x-0 bottom-0 h-2/3 bg-gradient-to-t from-[#1f140c]/85 via-[#1f140c]/35 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-4 text-white">
        <div className="min-w-0">
          <h3 className="line-clamp-2 text-[17px] font-extrabold leading-7 text-white drop-shadow">{collection.title}</h3>
          {typeof collection.vendors_count === "number" && (
            <p className="mt-0.5 text-xs text-white/85">{toFaDigits(collection.vendors_count)} جا</p>
          )}
        </div>
        <span className="flex size-8 shrink-0 translate-x-2 items-center justify-center rounded-full bg-surface/95 text-brand-600 opacity-0 transition duration-300 group-hover:translate-x-0 group-hover:opacity-100">
          <Icon name="arrow-start" className="size-4" strokeWidth={2.2} />
        </span>
      </div>
    </Link>
  );
}
