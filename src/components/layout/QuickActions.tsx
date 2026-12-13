"use client";
import * as React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/Icon";
import { cn } from "@/lib/cn";

/**
 * Mobile speed-dial (docs/03: a "+" FAB for contributing; docs/04: FAB sits bottom-left).
 * Contribution is the product's core loop, so on a phone it is one thumb-tap away from
 * every browsing page. On a vendor page "ثبت تجربه" goes straight to that vendor's review
 * form; elsewhere it opens the list so a place can be picked first.
 */

/** Pages with their own primary action or a full-screen task: no FAB there. */
const HIDDEN = [/^\/admin/, /^\/login/, /^\/onboarding/, /^\/add-vendor/, /^\/map/, /^\/chatbot/, /\/review$/, /^\/profile\/edit/];

export function QuickActions() {
  const pathname = usePathname();
  const [open, setOpen] = React.useState(false);

  React.useEffect(() => setOpen(false), [pathname]);
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  if (HIDDEN.some((re) => re.test(pathname))) return null;

  const vendorSlug = pathname.match(/^\/vendors\/([^/]+)$/)?.[1];
  const actions: { href: string; label: string; icon: IconName }[] = [
    vendorSlug
      ? { href: `/vendors/${vendorSlug}/review`, label: "ثبت تجربه برای همین‌جا", icon: "pen" }
      : { href: "/vendors", label: "ثبت تجربه (یه جا انتخاب کن)", icon: "pen" },
    { href: "/add-vendor", label: "معرفی جای جدید", icon: "pin" },
    { href: "/chatbot", label: "بپرس «کجا برم؟»", icon: "sparkles" },
  ];

  return (
    <div className="md:hidden">
      {/* scrim */}
      <button
        type="button"
        aria-hidden
        tabIndex={-1}
        onClick={() => setOpen(false)}
        className={cn(
          "fixed inset-0 z-40 bg-night/40 backdrop-blur-[2px] transition-opacity duration-300",
          open ? "opacity-100" : "pointer-events-none opacity-0",
        )}
      />
      <div className="fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom))] end-4 z-50 flex flex-col items-end gap-2.5">
        <ul id="quick-actions" className={cn("flex flex-col items-end gap-2", !open && "pointer-events-none")}>
          {actions.map((a, i) => (
            <li
              key={a.href}
              className={cn("transition duration-300 ease-brand", open ? "translate-y-0 opacity-100" : "translate-y-3 opacity-0")}
              style={{ transitionDelay: open ? `${(actions.length - 1 - i) * 45}ms` : "0ms" }}
            >
              <Link
                href={a.href}
                tabIndex={open ? 0 : -1}
                className="flex items-center gap-2.5 rounded-full border border-ink-200/70 bg-surface py-2 pe-2 ps-4 text-sm font-bold text-ink-800 shadow-pop"
              >
                {a.label}
                <span className="flex size-9 items-center justify-center rounded-full bg-brand-50 text-brand-600">
                  <Icon name={a.icon} className="size-[18px]" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="quick-actions"
          aria-label={open ? "بستن" : "مشارکت کن"}
          onClick={() => setOpen((v) => !v)}
          className="relative flex size-14 items-center justify-center rounded-full bg-brand-500 text-white shadow-[0_10px_24px_-6px_rgba(242,98,14,0.65)] transition duration-300 active:scale-95"
        >
          {!open && (
            <span className="absolute inset-0 rounded-full bg-brand-500 anim-pulse-ring" style={{ animationIterationCount: 3 }} aria-hidden />
          )}
          <Icon name="plus" className={cn("relative size-7 transition-transform duration-300 ease-brand", open && "rotate-[135deg]")} strokeWidth={2.2} />
        </button>
      </div>
    </div>
  );
}
