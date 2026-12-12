import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Spot } from "@/components/illustrations/Spot";

export default function NotFound() {
  return (
    <div className="container-app flex min-h-[70vh] flex-col items-center justify-center py-12 text-center">
      <Spot name="lost" className="w-56 sm:w-64" title="صفحه پیدا نشد" />
      <p className="mt-2 text-6xl font-black text-brand-500 tnum">۴۰۴</p>
      <h1 className="mt-3 text-2xl font-extrabold text-ink-900">این‌جا رو پیدا نکردیم</h1>
      <p className="mt-2 max-w-md text-sm leading-7 text-ink-500">
        شاید آدرس اشتباهه، یا این جا دیگه فعال نیست. بیا از اول بگردیم.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/" className={buttonClasses("primary", "lg")}>
          <Icon name="home" className="size-5" />
          برگرد خونه
        </Link>
        <Link href="/vendors" className={buttonClasses("outline", "lg")}>
          <Icon name="search" className="size-5" />
          کشف جاها
        </Link>
      </div>
    </div>
  );
}
