import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AddVendorForm } from "./AddVendorForm";

export const metadata: Metadata = { title: "اضافه کردن جا" };
export const dynamic = "force-dynamic";

export default async function AddVendorPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/add-vendor");

  return (
    <div className="container-app max-w-xl py-6 sm:py-8">
      <div className="mb-5">
        <h1 className="text-2xl font-extrabold text-ink-900">یه جای جدید معرفی کن</h1>
        <p className="mt-1.5 text-sm text-ink-500">
          یه رستوران، کافه یا جای خوب که می‌شناسی رو اضافه کن. بعد از تأیید ادمین به جایی‌رو اضافه
          می‌شه و ۲۵ امتیاز می‌گیری.
        </p>
      </div>
      <AddVendorForm />
    </div>
  );
}
