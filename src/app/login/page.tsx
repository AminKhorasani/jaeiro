import type { Metadata } from "next";
import { Suspense } from "react";
import { LoginForm } from "./LoginForm";
import { Spinner } from "@/components/ui/states";
import { LogoMark } from "@/components/brand/Logo";

export const metadata: Metadata = { title: "ورود / ثبت‌نام" };

export default function LoginPage() {
  return (
    <div className="container-app flex min-h-[70vh] items-center justify-center py-10">
      <div className="w-full max-w-sm">
        <div className="mb-6 text-center">
          <LogoMark size={64} className="mx-auto mb-3" priority />
          <h1 className="text-2xl font-extrabold text-ink-900">به جایی‌رو خوش اومدی</h1>
          <p className="mt-1.5 text-sm text-ink-500">
            با شماره موبایلت وارد شو؛ ثبت‌نام و ورود یکیه.
          </p>
        </div>

        <div className="card p-6">
          <Suspense fallback={<div className="flex justify-center py-10"><Spinner /></div>}>
            <LoginForm />
          </Suspense>
        </div>

        <p className="mt-4 text-center text-xs leading-6 text-ink-400">
          با ورود، با قوانین و حریم خصوصی جایی‌رو موافقت می‌کنی.
        </p>
      </div>
    </div>
  );
}
