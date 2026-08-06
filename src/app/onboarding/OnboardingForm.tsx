"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/form";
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

export function OnboardingForm({
  groups,
  defaultName,
  defaultAgeRange,
  defaultNeighborhood,
  defaultOccupation,
  initialInterestIds,
}: {
  groups: InterestGroup[];
  defaultName: string;
  defaultAgeRange: string;
  defaultNeighborhood: string;
  defaultOccupation: string;
  initialInterestIds: string[];
}) {
  const router = useRouter();
  const toast = useToast();

  const [step, setStep] = React.useState<1 | 2>(1);
  const [busy, setBusy] = React.useState(false);

  const [displayName, setDisplayName] = React.useState(defaultName);
  const [ageRange, setAgeRange] = React.useState(defaultAgeRange);
  const [neighborhood, setNeighborhood] = React.useState(defaultNeighborhood);
  const [occupation, setOccupation] = React.useState(defaultOccupation);
  const [selected, setSelected] = React.useState<Set<string>>(new Set(initialInterestIds));

  function toggleInterest(id: string) {
    setSelected((prev) => {
      const n = new Set(prev);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });
  }

  // Live estimate of profile completion (mirrors server logic in src/server/profile.ts).
  const completion = React.useMemo(() => {
    let score = 0;
    if (displayName.trim()) score += 20;
    if (ageRange) score += 10;
    score += 10; // city defaults to tehran
    if (selected.size >= 3) score += 30;
    if (selected.size >= 5) score += 20;
    if (occupation.trim() || neighborhood.trim()) score += 10;
    return Math.min(100, score);
  }, [displayName, ageRange, neighborhood, occupation, selected]);

  function goStep2(e: React.FormEvent) {
    e.preventDefault();
    if (displayName.trim().length < 2) {
      toast.show("نام نمایشی حداقل ۲ حرف باشه.", "error");
      return;
    }
    setStep(2);
  }

  async function submit() {
    if (selected.size < MIN_INTERESTS) {
      toast.show(`حداقل ${toFaDigits(MIN_INTERESTS)} علاقه‌مندی انتخاب کن.`, "error");
      return;
    }
    setBusy(true);
    try {
      await api.post("/onboarding", {
        display_name: displayName.trim(),
        age_range: ageRange || null,
        city: "tehran",
        neighborhood: neighborhood.trim() || null,
        occupation: occupation.trim() || null,
        interest_ids: Array.from(selected),
      });
      toast.show("پروفایلت آماده شد 🎉", "success");
      router.push("/");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  const progress = step === 1 ? 50 : 100;

  return (
    <div>
      {/* Header + progress */}
      <div className="mb-6">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-extrabold text-ink-900">
            {step === 1 ? "یه‌کم از خودت بگو" : "به چی علاقه داری؟"}
          </h1>
          <Link href="/" className="text-sm font-semibold text-ink-400 hover:text-ink-600">
            بعداً
          </Link>
        </div>
        <p className="mt-1 text-sm text-ink-500">
          {step === 1
            ? "این اطلاعات کمک می‌کنه پیشنهادهای بهتری بهت بدیم."
            : `حداقل ${toFaDigits(MIN_INTERESTS)} مورد انتخاب کن تا شروع کنیم.`}
        </p>
        <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-ink-100">
          <div
            className="h-full rounded-full bg-brand-500 transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>
        <div className="mt-1 text-end text-xs text-ink-400">
          گام {toFaDigits(step)} از ۲ · تکمیل پروفایل {toFaDigits(completion)}٪
        </div>
      </div>

      {step === 1 ? (
        <form onSubmit={goStep2} noValidate>
          <Field label="نام نمایشی" required>
            <Input
              autoFocus
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              placeholder="مثلاً علی، یا یه اسم باحال"
              maxLength={60}
            />
          </Field>

          <Field label="رده سنی">
            <Select value={ageRange} onChange={(e) => setAgeRange(e.target.value)}>
              <option value="">انتخاب کن</option>
              {AGE_RANGES.map((a) => (
                <option key={a.value} value={a.value}>
                  {a.label}
                </option>
              ))}
            </Select>
          </Field>

          <Field label="محله" hint="اختیاری">
            <Input
              value={neighborhood}
              onChange={(e) => setNeighborhood(e.target.value)}
              placeholder="مثلاً ولنجک، تجریش…"
              maxLength={60}
            />
          </Field>

          <Field label="شغل" hint="اختیاری">
            <Input
              value={occupation}
              onChange={(e) => setOccupation(e.target.value)}
              placeholder="مثلاً برنامه‌نویس، دانشجو…"
              maxLength={60}
            />
          </Field>

          <Button type="submit" className="w-full" size="lg">
            ادامه
          </Button>
        </form>
      ) : (
        <div>
          <div className="space-y-6">
            {groups.map((g) => (
              <div key={g.category}>
                <h2 className="mb-2.5 text-sm font-bold text-ink-700">{g.label}</h2>
                <div className="flex flex-wrap gap-2">
                  {g.items.map((it) => (
                    <Tag
                      key={it.id}
                      active={selected.has(it.id)}
                      onClick={() => toggleInterest(it.id)}
                      icon={it.icon ? <span>{it.icon}</span> : undefined}
                    >
                      {it.name_fa}
                    </Tag>
                  ))}
                </div>
              </div>
            ))}
          </div>

          <div className="sticky bottom-4 mt-8 flex items-center gap-3">
            <Button variant="outline" onClick={() => setStep(1)} size="lg" type="button">
              قبلی
            </Button>
            <Button
              onClick={submit}
              loading={busy}
              disabled={selected.size < MIN_INTERESTS}
              size="lg"
              className="flex-1"
              type="button"
            >
              {selected.size < MIN_INTERESTS
                ? `${toFaDigits(MIN_INTERESTS - selected.size)} مورد دیگه`
                : `بزن بریم (${toFaDigits(selected.size)})`}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
