"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type ApiClientError } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { Button } from "@/components/ui/Button";
import { Tag } from "@/components/ui/Tag";
import { RatingInput } from "@/components/ui/Rating";
import { Field, Textarea } from "@/components/ui/form";
import { experienceTypeLabels, ratingFieldLabels } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";

type SentimentTag = { id: string; name_fa: string };

/** An existing review being edited. Absent = creating a new one. */
export type ExistingReview = {
  id: string;
  status: string;
  experience_type: string;
  rating: number;
  food_rating: number | null;
  value_rating: number | null;
  atmosphere_rating: number | null;
  service_rating: number | null;
  text: string | null;
  tag_ids: string[];
};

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
  existing,
}: {
  vendorId: string;
  vendorSlug: string;
  vendorName: string;
  tags: SentimentTag[];
  existing?: ExistingReview | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const isEdit = Boolean(existing);

  const [experienceType, setExperienceType] = React.useState<string | null>(existing?.experience_type ?? null);
  const [rating, setRating] = React.useState(existing?.rating ?? 0);
  const [details, setDetails] = React.useState<Record<string, number>>({
    food_rating: existing?.food_rating ?? 0,
    value_rating: existing?.value_rating ?? 0,
    atmosphere_rating: existing?.atmosphere_rating ?? 0,
    service_rating: existing?.service_rating ?? 0,
  });
  const [tagIds, setTagIds] = React.useState<string[]>(existing?.tag_ids ?? []);
  const [text, setText] = React.useState(existing?.text ?? "");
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
    // 0 means "not rated" for the optional detail ratings; send null instead.
    const orNull = (v: number | undefined) => (v && v > 0 ? v : null);
    const payload = {
      experience_type: experienceType,
      rating,
      food_rating: orNull(details.food_rating),
      value_rating: orNull(details.value_rating),
      atmosphere_rating: orNull(details.atmosphere_rating),
      service_rating: orNull(details.service_rating),
      tag_ids: tagIds,
      text: text.trim() || null,
    };

    try {
      if (isEdit && existing) {
        const res = await api.patch<{ returned_to_moderation: boolean }>(`/reviews/${existing.id}`, payload);
        toast.show(
          res.returned_to_moderation
            ? "ویرایش شد — چون تغییر مهمی داشت، دوباره بررسی می‌شه ⏳"
            : "ویرایش ذخیره شد ✅",
          "success",
        );
      } else {
        await api.post("/reviews", { vendor_id: vendorId, ...payload });
        toast.show("ثبت شد، بعد از تأیید ادمین نمایش داده می‌شه ✅", "success");
      }
      router.push(`/vendors/${vendorSlug}`);
      router.refresh();
    } catch (e) {
      const err = e as ApiClientError;
      if (err.status === 401) {
        router.push(`/login?next=/vendors/${vendorSlug}/review`);
        return;
      }
      // Someone already has an active review here (e.g. two tabs open) — send them to edit it.
      if (err.code === "REVIEW_EXISTS") {
        setError("قبلاً برای این‌جا تجربه ثبت کرده‌ای. صفحه رو تازه کن تا ویرایشش کنی.");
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
        <h1 className="mt-1 text-2xl font-extrabold text-ink-900">{isEdit ? "ویرایش تجربه" : "ثبت تجربه"}</h1>
        <p className="mt-1 text-sm text-ink-500">
          {isEdit ? `تجربه‌ی ثبت‌شده‌ت توی «${vendorName}» رو ویرایش کن.` : `تجربه‌ت توی «${vendorName}» چطور بود؟`}
        </p>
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
        <div className="rounded-xl border border-amber-200 bg-amber-50 dark:border-amber-500/30 dark:bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
          {isEdit
            ? "⏳ اگه امتیاز، متن یا نوع تجربه‌ت رو عوض کنی، دوباره بررسی می‌شه و تا تأیید مجدد نمایش داده نمی‌شه."
            : "⏳ تجربه‌ت بعد از تأیید ادمین برای بقیه نمایش داده می‌شه. ممنون که تجربه‌ت رو ثبت می‌کنی 🙏"}
        </div>
        {error && <p className="text-sm font-medium text-danger">{error}</p>}
        <div className="flex items-center gap-2">
          <Button onClick={submit} loading={busy} size="lg" className="flex-1">
            {isEdit ? "ذخیره‌ی ویرایش" : "ثبت تجربه"}
          </Button>
          <Link href={`/vendors/${vendorSlug}`} className="text-sm text-ink-400 hover:text-ink-600">
            انصراف
          </Link>
        </div>
      </section>
    </div>
  );
}
