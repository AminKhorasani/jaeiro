import { Spot, type SpotName } from "@/components/illustrations/Spot";

/** Shared header for list pages: title + subtitle with an animated spot illustration. */
export function PageHero({
  title,
  subtitle,
  illustration,
  children,
}: {
  title: string;
  subtitle?: string;
  illustration: SpotName;
  children?: React.ReactNode;
}) {
  return (
    <header className="relative mb-6 flex items-center gap-4 overflow-hidden rounded-3xl border border-ink-200/60 bg-gradient-to-l from-brand-50 via-surface-warm to-surface px-5 py-4 sm:px-7 sm:py-5">
      <div className="bg-dots pointer-events-none absolute inset-0 opacity-50 [mask-image:linear-gradient(to_left,transparent,black)]" />
      <div className="relative min-w-0 flex-1">
        <h1 className="text-2xl font-black text-ink-900 sm:text-3xl">{title}</h1>
        {subtitle && <p className="mt-1.5 max-w-xl text-sm leading-7 text-ink-500">{subtitle}</p>}
        {children && <div className="mt-3">{children}</div>}
      </div>
      <Spot name={illustration} className="relative -my-2 hidden w-28 shrink-0 sm:block md:w-32" />
    </header>
  );
}
