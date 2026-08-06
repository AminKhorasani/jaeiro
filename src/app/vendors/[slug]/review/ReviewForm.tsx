"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { RatingInput } from "@/components/ui/Rating";
import { Field, Textarea } from "@/components/ui/form";
import { experienceTypeLabels, ratingFieldLabels } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";

type SentimentTag = { id: string; name_fa: string };

const experienceOrder = [
  "dine_in",
  "order",
  "date",
  "gathering",
  "football",
  "mafia",
  "work_meeting",
  "breakfast",
  "birthday",
  "other",
] as const;

const detailRatingFields = ["food_rating", "value_rating", "atmosphere_rating", "service_rating"] as const;

export function ReviewForm({
  vendorId,
  vendorSlug,
  vendorName,
  tags,
}: {
  vendorId: string;
  vendorSlug: string;
  vendorName: string;
  tags: SentimentTag[];
}) {
  const router = useRouter();
  const toast = useToast();

  const [experienceType, setExperienceType] = React.useState<string | null>(null);
  const [rating, setRating] = React.useState(0);
  const [details, setDetails] = React.useState<Record<string, number>>({});
  const [tagIds, setTagIds] = React.useState<string[]>([]);
  const [text, setText] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  function toggleTag(id: string) {
    setTagIds((cur) => (cur.includes(id) ? cur.filter((t) => t !== id) : [...cur, id]));
  }

  async function submit() {
    setError(null);
    if (!experienceType) {
      setError("اول بگو چه تجربه‌ای داشتی.");
      return;
    }
    if (rating < 1) {
      setError("امتیاز کلی رو ثبت کن.");
      return;
    }
    setBusy(true);
    try {
      await api.post("/reviews", {
        vendor_id: vendorId,
        experience_type: experienceType,
        rating,
        food_rating: details.food_rating ?? null,
        value_rating: details.value_rating ?? null,
        atmosphere_rating: details.atmosphere_rating ?? null,
        service_rating: details.service_rating ?? null,
        tag_ids: tagIds,
        text: text.trim() || null,
      });
      toast.show("ثبت شد، بعد از تأیید ادمین نمایش داده می‌شه ✅", "success");
      router.push(`/vendors/${vendorSlug}`);
    } catch (e) {
      const err = e as Error & { status?: number };
      if (err.status === 401) {
        router.push(`/login?next=/vendors/${vendorSlug}/review`);
        return;
      }
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-8">
      <header>
        <Link href={`/vendors/${vendorSlug}`} className="text-sm text-ink-400 hover:text-ink-600">
          → بازگشت به {vendorName}
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold text-ink-900">ثبت تجربه</h1>
        <p className="mt-1 text-sm text-ink-500">تجربه‌ت توی «{vendorName}» چطور بود؟</p>
      </header>

      {/* 1) Experience type */}
      <section className="card p-4">
        <h2 className="mb-1 font-bold text-ink-900">
          <span className="text-brand-600">۱.</span> چه تجربه‌ای داشتی؟ <span className="text-danger">*</span>
        </h2>
        <p className="mb-3 text-xs text-ink-400">یکی رو انتخاب کن.</p>
        <div className="flex flex-wrap gap-2">
          {experienceOrder.map((key) => (
            <button key={key} type="button" onClick={() => setExperienceType(key)}>
              <Tag active={experienceType === key}>{experienceTypeLabels[key]}</Tag>
            </button>
          ))}
        </div>
      </section>

      {/* 2) Ratings */}
      <section className="card space-y-3 p-4">
        <h2 className="font-bold text-ink-900">
          <span className="text-brand-600">۲.</span> امتیاز بده
        </h2>
        <div className="rounded-lg bg-brand-50/60 p-1">
          <RatingInput value={rating} onChange={setRating} label={`${ratingFieldLabels.rating} *`} />
        </div>
        <p className="text-xs text-ink-400">امتیازهای جزئی اختیاری‌ان.</p>
        {detailRatingFields.map((field) => (
          <RatingInput
            key={field}
            value={details[field] ?? 0}
            onChange={(v) => setDetails((d) => ({ ...d, [field]: v }))}
            label={ratingFieldLabels[field]}
          />
        ))}
      </section>

      {/* 3) Sentiment tags */}
      {tags.length > 0 && (
        <section className="card p-4">
          <h2 className="mb-1 font-bold text-ink-900">
            <span className="text-brand-600">۳.</span> چی به دلت نشست؟
          </h2>
          <p className="mb-3 text-xs text-ink-400">هر چندتا که می‌خوای انتخاب کن (اختیاری).</p>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <button key={t.id} type="button" onClick={() => toggleTag(t.id)}>
                <Tag active={tagIds.includes(t.id)}>{t.name_fa}</Tag>
              </button>
            ))}
          </div>
        </section>
      )}

      {/* 4) Text */}
      <section className="card p-4">
        <h2 className="mb-1 font-bold text-ink-900">
          <span className="text-brand-600">۴.</span> یه توضیح بنویس
        </h2>
        <Field hint={`اختیاری — حداکثر ${toFaDigits(2000)} کاراکتر`}>
          <Textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            maxLength={2000}
            placeholder="چی خوردی؟ فضاش چطور بود؟ به کی پیشنهادش می‌دی؟"
            className="min-h-32"
          />
        </Field>
      </section>

      {/* 5) Submit */}
      <section className="space-y-3">
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-700">
          ⏳ تجربه‌ت بعد از تأیید ادمین برای بقیه نمایش داده می‌شه. ممنون که تجربه‌ت رو ثبت می‌کنی 🙏
        </div>
        {error && <p className="text-sm font-medium text-danger">{error}</p>}
        <div className="flex items-center gap-2">
          <Button onClick={submit} loading={busy} size="lg" className="flex-1">
            ثبت تجربه
          </Button>
          <Link href={`/vendors/${vendorSlug}`} className="text-sm text-ink-400 hover:text-ink-600">
            انصراف
          </Link>
        </div>
      </section>
    </div>
  );
}
