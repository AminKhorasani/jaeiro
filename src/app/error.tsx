"use client";
import * as React from "react";
import Link from "next/link";
import { buttonClasses } from "@/components/ui/Button";
import { Spot } from "@/components/illustrations/Spot";

/** Route-level error boundary (docs/04 states: full-page error with retry). */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  React.useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="container-app flex min-h-[70vh] flex-col items-center justify-center py-12 text-center">
      <Spot name="plate" className="w-52" />
      <h1 className="mt-3 text-2xl font-extrabold text-ink-900">یه چیزی درست پیش نرفت</h1>
      <p className="mt-2 max-w-md text-sm leading-7 text-ink-500">نگران نباش، تقصیر تو نیست. یه بار دیگه امتحان کن.</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button onClick={reset} className={buttonClasses("primary", "lg")}>
          دوباره امتحان کن
        </button>
        <Link href="/" className={buttonClasses("outline", "lg")}>
          برگرد خونه
        </Link>
      </div>
    </div>
  );
}
