"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/cn";
import { roleLabels } from "@/lib/labels";
import { LogoMark } from "@/components/brand/Logo";
import { ThemeToggle } from "@/components/layout/ThemeToggle";

type NavItem = { href: string; label: string; icon: string; badge?: number };

const NAV_GROUPS: { title?: string; items: NavItem[] }[] = [
  { items: [{ href: "/admin", label: "داشبورد", icon: "📊" }] },
  {
    title: "محتوا",
    items: [
      { href: "/admin/users", label: "کاربران", icon: "👥" },
      { href: "/admin/vendors", label: "وندورها", icon: "🏪" },
      { href: "/admin/reviews", label: "ریویوها", icon: "📝" },
      { href: "/admin/tags", label: "تگ‌ها", icon: "🏷️" },
      { href: "/admin/events", label: "ایونت‌ها", icon: "📅" },
      { href: "/admin/collections", label: "کالکشن‌ها", icon: "📚" },
    ],
  },
  {
    title: "صف‌ها",
    items: [
      { href: "/admin/vendor-submissions", label: "درخواست وندورها", icon: "📥" },
      { href: "/admin/reports", label: "گزارش‌ها", icon: "🚩" },
    ],
  },
  {
    title: "سیستم",
    items: [{ href: "/admin/reputation", label: "اعتبار", icon: "⭐" }],
  },
];

export type AdminUser = {
  id: string;
  display_name: string | null;
  role: string;
};

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname === "/admin";
  return pathname === href || pathname.startsWith(href + "/");
}

export function AdminShell({ user, children }: { user: AdminUser; children: React.ReactNode }) {
  const pathname = usePathname();
  const [drawerOpen, setDrawerOpen] = React.useState(false);

  React.useEffect(() => {
    setDrawerOpen(false);
  }, [pathname]);

  const sidebar = (
    <nav className="flex h-full flex-col gap-5 overflow-y-auto p-4">
      <Link href="/admin" className="flex items-center gap-2.5 px-2 text-lg font-extrabold text-ink-900">
        <LogoMark size={32} />
        <span>جایی‌رو ادمین</span>
      </Link>
      {NAV_GROUPS.map((group, gi) => (
        <div key={gi} className="space-y-1">
          {group.title && (
            <div className="px-2 pb-1 text-xs font-bold text-ink-400">{group.title}</div>
          )}
          {group.items.map((item) => {
            const active = isActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-semibold transition",
                  active ? "bg-brand-50 text-brand-700" : "text-ink-600 hover:bg-ink-50",
                )}
              >
                <span className="text-base">{item.icon}</span>
                <span className="flex-1">{item.label}</span>
                {typeof item.badge === "number" && item.badge > 0 && (
                  <span className="rounded-full bg-danger px-1.5 py-0.5 text-[10px] font-bold text-white">
                    {item.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );

  return (
    <div className="min-h-screen bg-ink-50" dir="rtl">
      {/* Topbar */}
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-ink-100 bg-surface px-4">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setDrawerOpen(true)}
            className="rounded-md p-2 text-ink-600 hover:bg-ink-100 lg:hidden"
            aria-label="باز کردن منو"
          >
            ☰
          </button>
          <span className="flex items-center gap-2 font-bold text-ink-900 lg:hidden">
            <LogoMark size={26} />
            جایی‌رو ادمین
          </span>
        </div>
        <div className="flex items-center gap-3 text-sm">
          <ThemeToggle />
          <span className="text-ink-700">
            {user.display_name || "ادمین"}{" "}
            <span className="text-ink-400">({roleLabels[user.role] ?? user.role})</span>
          </span>
          <Link href="/" className="rounded-md px-3 py-1.5 text-ink-500 hover:bg-ink-100">
            بازگشت به سایت
          </Link>
        </div>
      </header>

      <div className="flex">
        {/* Desktop sidebar (right side, RTL) */}
        <aside className="sticky top-14 hidden h-[calc(100vh-3.5rem)] w-64 shrink-0 border-l border-ink-100 bg-surface lg:block">
          {sidebar}
        </aside>

        {/* Mobile drawer */}
        {drawerOpen && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <div className="absolute inset-0 bg-black/40" onClick={() => setDrawerOpen(false)} />
            <aside className="absolute inset-y-0 right-0 w-72 bg-surface shadow-pop">{sidebar}</aside>
          </div>
        )}

        <main className="min-w-0 flex-1 p-4 md:p-6">{children}</main>
      </div>
    </div>
  );
}
