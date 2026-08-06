import Link from "next/link";
import { Logo } from "@/components/brand/Logo";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-ink-200/70 bg-surface-warm">
      <div className="container-app flex flex-col items-center justify-between gap-4 py-8 text-sm text-ink-500 sm:flex-row">
        <Logo size={32} textClassName="text-base" />
        <p className="text-center text-ink-400">کامیونیتیِ تجربه‌های غذایی تهران — نسخه‌ی MVP</p>
        <div className="flex gap-4">
          <Link href="/collections" className="hover:text-ink-700">کالکشن‌ها</Link>
          <Link href="/events" className="hover:text-ink-700">ایونت‌ها</Link>
          <Link href="/add-vendor" className="hover:text-ink-700">افزودن جا</Link>
        </div>
      </div>
    </footer>
  );
}
