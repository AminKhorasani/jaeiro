"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const navLinks = [
  { href: "/vendors", label: "کشف جاها" },
  { href: "/#map", label: "نقشه" },
  { href: "/events", label: "ایونت‌ها" },
  { href: "/collections", label: "کالکشن‌ها" },
  { href: "/leaderboard", label: "لیدربورد" },
  { href: "/chatbot", label: "دستیار هوشمند", badge: "به‌زودی" },
];

/** Desktop primary nav with an animated active indicator. */
export function NavLinks() {
  const pathname = usePathname();
  return (
    <nav className="hidden items-center gap-0.5 md:flex" aria-label="ناوبری اصلی">
      {navLinks.map((l) => {
        const active = pathname === l.href || pathname.startsWith(l.href + "/");
        return (
          <Link
            key={l.href}
            href={l.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "relative rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "text-brand-700" : "text-ink-600 hover:bg-ink-100/70 hover:text-ink-900",
            )}
          >
            {l.label}
            {l.badge && (
              <span className="ms-1 hidden rounded-full bg-brand-50 px-1.5 py-px text-[10px] font-bold text-brand-600 xl:inline">
                {l.badge}
              </span>
            )}
            <span
              className={cn(
                "absolute inset-x-3 -bottom-[13px] h-[3px] origin-center rounded-full bg-brand-500 transition-transform duration-300",
                active ? "scale-x-100" : "scale-x-0",
              )}
            />
          </Link>
        );
      })}
    </nav>
  );
}
