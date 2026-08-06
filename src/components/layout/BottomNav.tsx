"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";

const items = [
  { href: "/", label: "خانه", icon: "🏠" },
  { href: "/map", label: "نقشه", icon: "🗺️" },
  { href: "/collections", label: "کالکشن", icon: "📚" },
  { href: "/leaderboard", label: "رتبه‌ها", icon: "🏆" },
  { href: "/profile", label: "پروفایل", icon: "👤" },
];

export function BottomNav() {
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-ink-100 bg-surface/95 backdrop-blur md:hidden">
      <div className="grid grid-cols-5">
        {items.map((it) => {
          const active = it.href === "/" ? pathname === "/" : pathname.startsWith(it.href);
          return (
            <Link
              key={it.href}
              href={it.href}
              className={cn("flex flex-col items-center gap-0.5 py-2 text-[11px]", active ? "text-brand-600" : "text-ink-400")}
            >
              <span className="text-lg">{it.icon}</span>
              {it.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
