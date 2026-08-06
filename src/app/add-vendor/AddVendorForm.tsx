"use client";

import * as React from "react";
import Link from "next/link";
import { api } from "@/lib/client/api";
import { Button, buttonClasses } from "@/components/ui/Button";
import { Field, Input, Textarea, Select } from "@/components/ui/form";
import { Tag } from "@/components/ui/Tag";
import { useToast } from "@/components/ui/Toast";
import { vendorTypeLabels } from "@/lib/labels";
import { vendorTypes } from "@/lib/validation";

type TagItem = { id: string; slug: string; name_fa: string };

const MAX_TAGS = 6;

export function AddVendorForm() {
  const toast = useToast();

  const [done, setDone] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  const [name, setName] = React.useState("");
  const [vendorType, setVendorType] = React.useState<string>("");
  const [neighborhood, setNeighborhood] = React.useState("");
  const [address, setAddress] = React.useState("");
  const [latitude, setLatitude] = React.useState("");
  const [longitude, setLongitude] = React.useState("");
  const [phone, setPhone] = React.useState("");
  const [website, setWebsite] = React.useState("");
  const [instagram, setInstagram] = React.useState("");
  const [note, setNote] = React.useState("");
  const [hasExperience, setHasExperience] = React.useState(false);

  const [tags, setTags] = React.useState<TagItem[]>([]);
  const [selectedTags, setSelectedTags] = React.useState<Set<string>>(new Set());

  React.useEffect(() => {
    api
      .get<{ tags: TagItem[] }>("/tags")
      .then((res) => setTags(res.tags))
      .catch(() => {
        /* tags are optional; ignore load failure */
      });
  }, []);

  function toggleTag(slug: string) {
    setSelectedTags((prev) => {
      const n = new Set(prev);
      if (n.has(slug)) n.delete(slug);
      else if (n.size < MAX_TAGS) n.add(slug);
      else toast.show(`حداکثر ${MAX_TAGS} تگ می‌تونی انتخاب کنی.`, "info");
      return n;
    });
  }

  function parseCoord(v: string): number | null {
    const t = v.trim();
    if (!t) return null;
    const n = Number(t);
    return Number.isFinite(n) ? n : null;
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (name.trim().length < 2) {
      toast.show("اسم جا رو وارد کن.", "error");
      return;
    }
    if (!vendorType) {
      toast.show("نوع جا رو انتخاب کن.", "error");
      return;
    }
    setBusy(true);
    try {
      await api.post("/vendor-submissions", {
        name: name.trim(),
        vendor_type: vendorType,
        address: address.trim() || null,
        neighborhood: neighborhood.trim() || null,
        latitude: parseCoord(latitude),
        longitude: parseCoord(longitude),
        phone: phone.trim() || null,
        website: website.trim() || null,
        instagram_handle: instagram.trim().replace(/^@/, "") || null,
        note: note.trim() || null,
        suggested_tags: Array.from(selectedTags),
        user_has_experience: hasExperience,
      });
      setDone(true);
    } catch (err) {
      toast.show((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  if (done) {
    return (
      <div className="card flex flex-col items-center px-6 py-12 text-center">
        <div className="mb-4 text-5xl">🎉</div>
        <h2 className="text-xl font-extrabold text-ink-900">ممنون!</h2>
        <p className="mt-2 max-w-sm text-sm leading-7 text-ink-600">
          بعد از تأیید ادمین اضافه می‌شه و ۲۵ امتیاز می‌گیری.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => {
              setDone(false);
              setName("");
              setVendorType("");
              setNeighborhood("");
              setAddress("");
              setLatitude("");
              setLongitude("");
              setPhone("");
              setWebsite("");
              setInstagram("");
              setNote("");
              setHasExperience(false);
              setSelectedTags(new Set());
            }}
            className={buttonClasses("primary", "md")}
          >
            یه جای دیگه اضافه کن
          </button>
          <Link href="/profile" className={buttonClasses("outline", "md")}>
            دیدن پیشنهادهام
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="card p-5 sm:p-6">
      <Field label="اسم جا" required>
        <Input
          autoFocus
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="مثلاً کافه نگاه"
          maxLength={120}
        />
      </Field>

      <Field label="نوع جا" required>
        <Select value={vendorType} onChange={(e) => setVendorType(e.target.value)}>
          <option value="">انتخاب کن</option>
          {vendorTypes.map((t) => (
            <option key={t} value={t}>
              {vendorTypeLabels[t]}
            </option>
          ))}
        </Select>
      </Field>

      <Field label="محله">
        <Input
          value={neighborhood}
          onChange={(e) => setNeighborhood(e.target.value)}
          placeholder="مثلاً ولنجک، تجریش…"
          maxLength={60}
        />
      </Field>

      <Field label="آدرس">
        <Textarea
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="آدرس کامل (اگه می‌دونی)"
          maxLength={300}
          className="min-h-16"
        />
      </Field>

      <div className="grid grid-cols-2 gap-3">
        <Field label="عرض جغرافیایی" hint="اختیاری — اگه می‌دونی">
          <Input
            dir="ltr"
            inputMode="decimal"
            value={latitude}
            onChange={(e) => setLatitude(e.target.value)}
            placeholder="35.7219"
          />
        </Field>
        <Field label="طول جغرافیایی" hint="اختیاری — اگه می‌دونی">
          <Input
            dir="ltr"
            inputMode="decimal"
            value={longitude}
            onChange={(e) => setLongitude(e.target.value)}
            placeholder="51.3347"
          />
        </Field>
      </div>

      <Field label="شماره تماس">
        <Input
          dir="ltr"
          inputMode="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="۰۲۱…"
          maxLength={20}
        />
      </Field>

      <Field label="وب‌سایت">
        <Input
          dir="ltr"
          value={website}
          onChange={(e) => setWebsite(e.target.value)}
          placeholder="example.com"
          maxLength={200}
        />
      </Field>

      <Field label="اینستاگرام">
        <Input
          dir="ltr"
          value={instagram}
          onChange={(e) => setInstagram(e.target.value)}
          placeholder="@username"
          maxLength={40}
        />
      </Field>

      <Field label="توضیحات" hint="چی این جا رو خاص می‌کنه؟">
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder="هرچی که فکر می‌کنی بقیه باید بدونن…"
          maxLength={2000}
        />
      </Field>

      {tags.length > 0 && (
        <Field label="تگ‌های پیشنهادی" hint={`چند تا تگ که بهش می‌خوره انتخاب کن (حداکثر ${MAX_TAGS})`}>
          <div className="flex flex-wrap gap-2">
            {tags.map((t) => (
              <Tag key={t.slug} active={selectedTags.has(t.slug)} onClick={() => toggleTag(t.slug)}>
                {t.name_fa}
              </Tag>
            ))}
          </div>
        </Field>
      )}

      <label className="mb-5 flex cursor-pointer items-center gap-2.5 rounded-lg border border-ink-200 bg-ink-50 px-3 py-3">
        <input
          type="checkbox"
          checked={hasExperience}
          onChange={(e) => setHasExperience(e.target.checked)}
          className="size-4 accent-brand-500"
        />
        <span className="text-sm font-medium text-ink-700">خودت اینجا رفتی؟</span>
      </label>

      <Button type="submit" loading={busy} className="w-full" size="lg">
        ثبت جا
      </Button>
    </form>
  );
}
