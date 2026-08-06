"use client";
import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api, type ApiClientError } from "@/lib/client/api";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select, Textarea } from "@/components/ui/form";
import { Tag } from "@/components/ui/Tag";
import { useToast } from "@/components/ui/Toast";
import { toFaDigits } from "@/lib/format";

export type InterestGroup = {
  category: string;
  label: string;
  items: { id: string; name_fa: string; icon: string | null }[];
};

const AGE_RANGES: { value: string; label: string }[] = [
  { value: "18_24", label: "۱۸ تا ۲۴" },
  { value: "25_34", label: "۲۵ تا ۳۴" },
  { value: "35_44", label: "۳۵ تا ۴۴" },
  { value: "45_plus", label: "۴۵ به بالا" },
];

const MIN_INTERESTS = 3;
const BIO_MAX = 280;

/**
 * Single-page profile editor backed by PATCH /api/v1/users/me.
 *
 * Distinct from /onboarding on purpose: onboarding is a guided first-run wizard,
 * this is a flat "change one thing and save" form. It is also the only place `bio`
 * can be set — the API accepted it but nothing ever sent it.
 */
export function ProfileEditForm({
  groups,
  initial,
}: {
  groups: InterestGroup[];
  initial: {
    display_name: string;
    age_range: string;
    neighborhood: string;
    occupation: string;
    bio: string;
    interest_ids: string[];
  };
}) {
  const router = useRouter();
  const toast = useToast();

  const [displayName, setDisplayName] = React.useState(initial.display_name);
  const [ageRange, setAgeRange] = React.useState(initial.age_range);
  const [neighborhood, setNeighborhood] = React.useState(initial.neighborhood);
  const [occupation, setOccupation] = React.useState(initial.occupation);
  const [bio, setBio] = React.useState(initial.bio);
  const [selected, setSelected] = React.useState<Set<string>>(new Set(initial.interest_ids));
  const [error, setError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);

  function toggleInterest(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  async function save() {
    setError(null);
    const name = displayName.trim();
    if (name.length < 2) {
      setError("نام نمایشی حداقل ۲ حرف باشه.");
      return;
    }
    if (selected.size < MIN_INTERESTS) {
      setError(`حداقل ${toFaDigits(MIN_INTERESTS)} علاقه‌مندی انتخاب کن.`);
      return;
    }

    setBusy(true);
    try {
      await api.patch("/users/me", {
        display_name: name,
        age_range: ageRange || null,
        neighborhood: neighborhood.trim() || null,
        occupation: occupation.trim() || null,
        bio: bio.trim() || null,
        interest_ids: Array.from(selected),
      });
      toast.show("پروفایلت به‌روز شد ✅", "success");
      router.push("/profile");
      router.refresh();
    } catch (e) {
      const err = e as ApiClientError;
      if (err.status === 401) {
        router.push("/login?next=/profile/edit");
        return;
      }
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <Link href="/profile" className="text-sm text-ink-400 hover:text-ink-600">
          → بازگشت به پروفایل
        </Link>
        <h1 className="mt-1 text-2xl font-extrabold text-ink-900">ویرایش پروفایل</h1>
      </header>

      <section className="card space-y-4 p-4 sm:p-5">
        <h2 className="font-bold text-ink-900">اطلاعات پایه</h2>

        <Field label="نام نمایشی" hint="این اسم کنار تجربه‌هات دیده می‌شه.">
          <Input
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            maxLength={60}
            placeholder="مثلاً: سارا"
          />
        </Field>

        <Field label="بازه‌ی سنی" hint="اختیاری">
          <Select value={ageRange} onChange={(e) => setAgeRange(e.target.value)}>
            <option value="">انتخاب نشده</option>
            {AGE_RANGES.map((a) => (
              <option key={a.value} value={a.value}>
                {a.label}
              </option>
            ))}
          </Select>
        </Field>

        <Field label="محله" hint="اختیاری — کمک می‌کنه پیشنهادهای نزدیک‌تری ببینی.">
          <Input
            value={neighborhood}
            onChange={(e) => setNeighborhood(e.target.value)}
            maxLength={60}
            placeholder="مثلاً: یوسف‌آباد"
          />
        </Field>

        <Field label="شغل" hint="اختیاری">
          <Input
            value={occupation}
            onChange={(e) => setOccupation(e.target.value)}
            maxLength={60}
            placeholder="مثلاً: طراح"
          />
        </Field>

        <Field label="درباره‌ی من" hint={`اختیاری — حداکثر ${toFaDigits(BIO_MAX)} کاراکتر`}>
          <Textarea
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            maxLength={BIO_MAX}
            placeholder="یه چیزی درباره‌ی سلیقه‌ی غذاییت بنویس…"
            className="min-h-24"
          />
        </Field>
      </section>

      <section className="card space-y-4 p-4 sm:p-5">
        <div>
          <h2 className="font-bold text-ink-900">علاقه‌مندی‌ها</h2>
          <p className="mt-0.5 text-xs text-ink-400">
            حداقل {toFaDigits(MIN_INTERESTS)} تا — الان {toFaDigits(selected.size)} تا انتخاب کردی.
          </p>
        </div>

        {groups.map((group) => (
          <div key={group.category}>
            <h3 className="mb-2 text-sm font-semibold text-ink-600">{group.label}</h3>
            <div className="flex flex-wrap gap-2">
              {group.items.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => toggleInterest(item.id)}
                  aria-pressed={selected.has(item.id)}
                >
                  <Tag active={selected.has(item.id)} icon={item.icon ?? undefined}>
                    {item.name_fa}
                  </Tag>
                </button>
              ))}
            </div>
          </div>
        ))}
      </section>

      {error && <p className="text-sm font-medium text-danger">{error}</p>}

      <div className="flex items-center gap-3">
        <Button onClick={save} loading={busy} size="lg" className="flex-1">
          ذخیره‌ی تغییرات
        </Button>
        <Link href="/profile" className="text-sm text-ink-400 hover:text-ink-600">
          انصراف
        </Link>
      </div>
    </div>
  );
}
