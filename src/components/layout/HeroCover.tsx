import { cn } from "@/lib/cn";
import type { Cover } from "@/lib/art";

/**
 * Full-bleed cover for detail pages (vendor / event / collection).
 * A real photo fills the frame; an illustrated cover is shown whole on its tint instead
 * of being blown up to fill a 21:9 hero. A warm scrim keeps the white title legible:
 * espresso over photos (an orange wash would discolour the food), brand over illustrations.
 */
export function HeroCover({ cover, alt, children }: { cover: Cover; alt: string; children: React.ReactNode }) {
  return (
    <section className={cn("relative aspect-[16/9] w-full overflow-hidden sm:aspect-[21/9]", cover.tint)}>
      {cover.illustrated && <div className="bg-dots pointer-events-none absolute inset-0 opacity-60" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={cover.src}
        alt={cover.illustrated ? "" : alt}
        className={cover.illustrated ? "relative mx-auto h-full w-auto max-w-none object-contain" : "size-full object-cover"}
      />
      <div
        className={cn(
          "absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t to-transparent",
          cover.illustrated ? "from-brand-900/90 via-brand-900/35" : "from-[#1f140c]/85 via-[#1f140c]/30",
        )}
      />
      <div className="container-app absolute inset-x-0 bottom-0 pb-5 text-white">{children}</div>
    </section>
  );
}
