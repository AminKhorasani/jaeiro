import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClasses } from "@/components/ui/Button";
import { isAdminRole } from "@/lib/auth";
import { Logo } from "@/components/brand/Logo";

const navLinks = [
  { href: "/map", label: "نقشه" },
  { href: "/events", label: "ایونت‌ها" },
  { href: "/collections", label: "کالکشن‌ها" },
  { href: "/leaderboard", label: "لیدربورد" },
  { href: "/chatbot", label: "دستیار هوشمند" },
];

export async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-ink-100 bg-surface/90 backdrop-blur">
      <div className="container-app flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-6">
          <Link href="/" aria-label="جایی‌رو — خانه" className="flex items-center">
            <Logo size={36} responsive textClassName="text-xl" priority />
          </Link>
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((l) => (
              <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-ink-600 hover:bg-ink-100 hover:text-ink-900">
                {l.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <Link href="/add-vendor" className={buttonClasses("outline", "sm", "hidden sm:inline-flex")}>
            + افزودن جا
          </Link>
          {user ? (
            <>
              {isAdminRole(user.role) && (
                <Link href="/admin" className="rounded-lg px-3 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-100">
                  پنل ادمین
                </Link>
              )}
              <Link href="/profile" className="flex items-center gap-2 rounded-full p-1 pe-3 hover:bg-ink-100">
                <Avatar name={user.display_name} size={32} />
                <span className="hidden text-sm font-medium text-ink-700 sm:inline">{user.display_name ?? "پروفایل"}</span>
              </Link>
            </>
          ) : (
            <Link href="/login" className={buttonClasses("primary", "sm")}>
              ورود / ثبت‌نام
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
