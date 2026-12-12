"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { Icon, type IconName } from "@/components/ui/Icon";

const items: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "خانه", icon: "home" },
  { href: "/#map", label: "نقشه", icon: "map" },
  { href: "/collections", label: "کالکشن", icon: "collection" },
  { href: "/leaderboard", label: "رتبه‌ها", icon: "trophy" },
  { href: "/profile", label: "پروفایل", icon: "user" },
];

export function BottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <nav
      aria-label="ناوبری پایین"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-200/60 bg-surface/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md md:hidden"
    >
      <div className="grid grid-cols-5">
        {items.map((it) => {
          const active = it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative flex flex-col items-center gap-1 pb-2 pt-2.5 text-[11px] font-medium transition-colors",
                active ? "text-brand-600" : "text-ink-400 hover:text-ink-600",
              )}
            >
              <span
                className={cn(
                  "absolute top-0 h-[3px] w-8 rounded-b-full bg-brand-500 transition-transform duration-300",
                  active ? "scale-x-100" : "scale-x-0",
                )}
              />
              <span
                className={cn(
                  "flex h-7 w-12 items-center justify-center rounded-full transition-all duration-300",
                  active ? "bg-brand-50 scale-105" : "bg-transparent",
                )}
              >
                <Icon name={it.icon} className={cn("size-[22px] transition-transform", active && "anim-pop")} strokeWidth={active ? 2.1 : 1.8} />
              </span>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
