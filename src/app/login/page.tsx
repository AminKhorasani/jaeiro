import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";
import { Spinner } from "@/components/ui/states";
import { LogoMark } from "@/components/brand/Logo";
import { Spot } from "@/components/illustrations/Spot";
import { Icon, type IconName } from "@/components/ui/Icon";

export const metadata: Metadata = { title: "ورود / ثبت‌نام" };

const perks: { icon: IconName; text: string }[] = [
  { icon: "bookmark", text: "جاهای موردعلاقه‌ت رو ذخیره کن" },
  { icon: "pen", text: "تجربه‌ت رو ثبت کن و به بقیه کمک کن" },
  { icon: "trophy", text: "امتیاز و نشان بگیر، تو لیدربورد بالا برو" },
];

export default function LoginPage() {
  return (
    <div className="container-app flex min-h-[75vh] items-center justify-center py-10">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-[2rem] border border-ink-200/70 bg-surface shadow-pop lg:grid-cols-2">
        {/* brand panel */}
        <div className="relative hidden flex-col justify-between overflow-hidden bg-gradient-to-br from-brand-50 via-surface-warm to-brand-100 p-8 lg:flex">
          <div className="bg-dots pointer-events-none absolute inset-0 opacity-70" />
          <div className="relative">
            <h2 className="text-2xl font-black leading-snug text-ink-900">
              به کامیونیتیِ
              <br />
              <span className="text-brand-600">تجربه‌های غذایی تهران</span> بپیوند
            </h2>
            <ul className="mt-6 space-y-3">
              {perks.map((p, i) => (
                <li
                  key={p.text}
                  className="flex animate-fade-up items-center gap-3 text-sm font-medium text-ink-700"
                  style={{ animationDelay: `${0.15 + i * 0.12}s` }}
                >
                  <span className="flex size-9 items-center justify-center rounded-xl bg-surface text-brand-600 shadow-sm">
                    <Icon name={p.icon} className="size-[18px]" />
                  </span>
                  {p.text}
                </li>
              ))}
            </ul>
          </div>
          <Spot name="community" className="relative mx-auto mt-6 w-56" />
        </div>

        {/* form */}
        <div className="p-6 sm:p-10">
          <div className="mb-6 text-center">
            <LogoMark size={64} className="mx-auto mb-3 shadow-card" animate="loop" />
            <h1 className="text-2xl font-extrabold text-ink-900">به جایی‌رو خوش اومدی</h1>
            <p className="mt-1.5 text-sm text-ink-500">با شماره موبایلت وارد شو؛ ثبت‌نام و ورود یکیه.</p>
          </div>

          <Suspense fallback={<div className="flex justify-center py-10"><Spinner /></div>}>
            <LoginForm />
          </Suspense>

          <p className="mt-6 flex items-center justify-center gap-1.5 text-center text-xs leading-6 text-ink-400">
            <Icon name="shield" className="size-4 text-leaf-500" />
            شماره‌ت هیچ‌وقت به کسی نشون داده نمی‌شه. با ورود، با قوانین جایی‌رو موافقت می‌کنی.
          </p>
        </div>
      </div>
    </div>
  );
}
