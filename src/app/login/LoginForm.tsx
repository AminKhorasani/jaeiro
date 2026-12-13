"use client";

import * as React from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { toFaDigits } from "@/lib/format";

type RequestOtpResponse = { sent: boolean; dev_code?: string };
type VerifyOtpResponse = {
  user: { id: string };
  is_new: boolean;
  needs_onboarding: boolean;
};

const RESEND_SECONDS = 60;

export function LoginForm() {
  const router = useRouter();
  const search = useSearchParams();
  const toast = useToast();
  const next = search.get("next") || "/";

  const [step, setStep] = React.useState<1 | 2>(1);
  const [phone, setPhone] = React.useState("");
  const [code, setCode] = React.useState("");
  const [devCode, setDevCode] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [cooldown, setCooldown] = React.useState(0);

  // Resend cooldown timer.
  React.useEffect(() => {
    if (cooldown <= 0) return;
    const t = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [cooldown]);

  async function sendCode(targetPhone: string) {
    setBusy(true);
    try {
      const res = await api.post<RequestOtpResponse>("/auth/request-otp", { phone: targetPhone });
      setDevCode(res.dev_code ?? null);
      setStep(2);
      setCode("");
      setCooldown(RESEND_SECONDS);
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  async function onSubmitPhone(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = phone.trim();
    if (trimmed.length < 10) {
      toast.show("شماره موبایل رو درست وارد کن.", "error");
      return;
    }
    await sendCode(trimmed);
  }

  async function onSubmitCode(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = code.trim();
    if (trimmed.length < 4) {
      toast.show("کد تأیید رو کامل وارد کن.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await api.post<VerifyOtpResponse>("/auth/verify-otp", { phone: phone.trim(), code: trimmed });
      toast.show("خوش اومدی! 🎉", "success");
      router.push(res.needs_onboarding ? "/onboarding" : next);
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (step === 1) {
    return (
      <form onSubmit={onSubmitPhone} noValidate>
        <Field label="شماره موبایل">
          <Input
            type="tel"
            inputMode="numeric"
            dir="ltr"
            autoFocus
            autoComplete="tel"
            placeholder="۰۹۱۲۳۴۵۶۷۸۹"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            className="text-center tnum tracking-widest"
          />
        </Field>
        <Button type="submit" loading={busy} className="w-full" size="lg">
          ارسال کد تأیید
        </Button>
      </form>
    );
  }

  return (
    <form onSubmit={onSubmitCode} noValidate>
      <div className="mb-4 text-center text-sm text-ink-600">
        کد تأیید به شماره{" "}
        <span dir="ltr" className="font-semibold text-ink-800 tnum">
          {toFaDigits(phone)}
        </span>{" "}
        ارسال شد.
      </div>

      {devCode && (
        <div className="mb-4 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 px-3 py-2 text-center text-sm font-semibold text-amber-700 dark:text-amber-300">
          کد تست: {toFaDigits(devCode)}
        </div>
      )}

      <Field label="کد تأیید">
        <Input
          type="text"
          inputMode="numeric"
          dir="ltr"
          autoFocus
          autoComplete="one-time-code"
          maxLength={6}
          placeholder="۱۲۳۴۵۶"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="text-center text-lg tnum tracking-[0.5em]"
        />
      </Field>

      <Button type="submit" loading={busy} className="w-full" size="lg">
        ورود
      </Button>

      <div className="mt-4 flex items-center justify-between text-sm">
        <button
          type="button"
          onClick={() => {
            setStep(1);
            setCode("");
            setDevCode(null);
          }}
          className="font-semibold text-ink-500 hover:text-ink-700"
        >
          تغییر شماره
        </button>
        <button
          type="button"
          disabled={cooldown > 0 || busy}
          onClick={() => sendCode(phone.trim())}
          className="font-semibold text-brand-600 disabled:text-ink-400"
        >
          {cooldown > 0 ? `ارسال مجدد (${toFaDigits(cooldown)})` : "ارسال مجدد کد"}
        </button>
      </div>
    </form>
  );
}
