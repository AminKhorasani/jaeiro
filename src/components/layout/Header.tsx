import { Suspense } from "react";
import Link from "next/link";
import { getCurrentUser } from "@/lib/auth";
import { Avatar } from "@/components/ui/Avatar";
import { buttonClasses } from "@/components/ui/Button";
import { isAdminRole } from "@/lib/auth";
import { Logo } from "@/components/brand/Logo";
import { Icon } from "@/components/ui/Icon";
import { SearchBar } from "./SearchBar";
import { NavLinks } from "./NavLinks";
import { ThemeToggle } from "./ThemeToggle";

export async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="sticky top-0 z-40 border-b border-ink-200/60 bg-surface/85 backdrop-blur-md supports-[backdrop-filter]:bg-surface/75">
      <div className="container-app flex h-16 items-center justify-between gap-4">
        <div className="flex items-center gap-5">
          <Link href="/" aria-label="جایی‌رو — خانه" className="flex items-center">
            <Logo size={48} responsive textClassName="text-[1.7rem] font-black" />
          </Link>
          <NavLinks />
        </div>

        {/* Suspense: SearchBar reads useSearchParams, which opts its subtree out of
            static rendering unless it is wrapped. */}
        <Suspense fallback={<div className="hidden max-w-xs flex-1 lg:block" />}>
          <SearchBar className="hidden max-w-xs flex-1 lg:block" />
        </Suspense>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Link
            href="/vendors"
            aria-label="جستجو"
            className="flex size-10 items-center justify-center rounded-xl text-ink-600 transition hover:bg-ink-100 lg:hidden"
          >
            <Icon name="search" />
          </Link>
          <Link href="/add-vendor" className={buttonClasses("outline", "sm", "hidden sm:inline-flex")}>
            <Icon name="plus" className="size-4" strokeWidth={2.2} />
            افزودن جا
          </Link>
          {user ? (
            <>
              {isAdminRole(user.role) && (
                <Link
                  href="/admin"
                  className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-semibold text-ink-600 hover:bg-ink-100 sm:inline-flex"
                >
                  <Icon name="shield" className="size-4" />
                  پنل ادمین
                </Link>
              )}
              <Link href="/profile" className="flex items-center gap-2 rounded-full p-1 pe-3 ring-1 ring-transparent transition hover:bg-ink-100 hover:ring-ink-200">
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
