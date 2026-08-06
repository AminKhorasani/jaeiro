import type { Metadata } from "next";
import { getFeaturedCollections } from "@/server/queries";
import { ChatbotForm } from "./ChatbotForm";
import { LogoMark } from "@/components/brand/Logo";

export const metadata: Metadata = {
  title: "دستیار هوشمند",
  description: "بپرس کجا برم؛ دستیار جایی‌رو بهت کالکشن‌های مناسب رو پیشنهاد می‌ده.",
};
export const dynamic = "force-dynamic";

export default async function ChatbotPage() {
  const featured = await getFeaturedCollections(6);

  return (
    <div className="container-app max-w-2xl py-8">
      {/* Hero */}
      <div className="overflow-hidden rounded-3xl border border-brand-100 bg-gradient-to-br from-brand-50 via-surface-warm to-leaf-50 p-6 text-center sm:p-10">
        <div className="relative mx-auto mb-3 w-fit">
          <LogoMark size={64} className="shadow-card" />
          <span className="absolute -bottom-1 -left-1 flex size-6 items-center justify-center rounded-full bg-white text-sm shadow-card">🤖</span>
        </div>
        <h1 className="text-2xl font-extrabold text-ink-900 sm:text-3xl">
          دستیار هوشمند جایی‌رو به‌زودی فعال می‌شه
        </h1>
        <p className="mx-auto mt-3 max-w-md text-sm leading-7 text-ink-600 sm:text-base">
          همین حالا بپرس «کجا برم؟»؛ سؤالت رو ذخیره می‌کنیم و وقتی دستیار آماده شد، بهترین جاها رو
          برات پیدا می‌کنه. فعلاً هم چند تا کالکشن مرتبط بهت نشون می‌دیم.
        </p>
      </div>

      <div className="mt-8">
        <ChatbotForm featured={featured} />
      </div>
    </div>
  );
}
