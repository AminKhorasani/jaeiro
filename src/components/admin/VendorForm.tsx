"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea, Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/client/api";
import { vendorTypeLabels, vendorStatusLabels, tagCategoryLabels } from "@/lib/labels";
import { vendorTypes } from "@/lib/validation";

export type TagOption = { id: string; name_fa: string; category: string };

export type VendorFormValues = {
  id?: string;
  name: string;
  vendor_type: string;
  status: string;
  description: string;
  address: string;
  neighborhood: string;
  latitude: string;
  longitude: string;
  phone: string;
  price_range: string;
  instagram_handle: string;
  hero_image_url: string;
  tag_ids: string[];
};

const STATUSES = ["active", "inactive", "closed", "archived"] as const;

export function VendorForm({
  initial,
  tags,
}: {
  initial?: Partial<VendorFormValues>;
  tags: TagOption[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [saving, setSaving] = React.useState(false);
  const [v, setV] = React.useState<VendorFormValues>({
    name: "",
    vendor_type: "restaurant",
    status: "active",
    description: "",
    address: "",
    neighborhood: "",
    latitude: "",
    longitude: "",
    phone: "",
    price_range: "",
    instagram_handle: "",
    hero_image_url: "",
    tag_ids: [],
    ...initial,
  });

  const isEdit = Boolean(v.id);

  function set<K extends keyof VendorFormValues>(key: K, value: VendorFormValues[K]) {
    setV((s) => ({ ...s, [key]: value }));
  }

  function toggleTag(id: string) {
    setV((s) => ({
      ...s,
      tag_ids: s.tag_ids.includes(id) ? s.tag_ids.filter((t) => t !== id) : [...s.tag_ids, id],
    }));
  }

  async function save() {
    setSaving(true);
    try {
      const payload = {
        name: v.name,
        vendor_type: v.vendor_type,
        status: v.status,
        description: v.description || null,
        address: v.address || null,
        neighborhood: v.neighborhood || null,
        latitude: v.latitude ? Number(v.latitude) : null,
        longitude: v.longitude ? Number(v.longitude) : null,
        phone: v.phone || null,
        price_range: v.price_range ? Number(v.price_range) : null,
        instagram_handle: v.instagram_handle || null,
        hero_image_url: v.hero_image_url || null,
        tag_ids: v.tag_ids,
      };
      if (isEdit) {
        await api.patch(`/admin/vendors/${v.id}`, payload);
      } else {
        await api.post("/admin/vendors", payload);
      }
      toast.show("ذخیره شد.", "success");
      router.push("/admin/vendors");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  const grouped = React.useMemo(() => {
    const m = new Map<string, TagOption[]>();
    for (const t of tags) {
      const arr = m.get(t.category) || [];
      arr.push(t);
      m.set(t.category, arr);
    }
    return [...m.entries()];
  }, [tags]);

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-ink-900">
          {isEdit ? "ویرایش وندور" : "وندور جدید"}
        </h1>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => router.push("/admin/vendors")}>
            انصراف
          </Button>
          <Button loading={saving} onClick={save} disabled={v.name.trim().length < 2}>
            ذخیره
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-ink-100 bg-surface p-5">
        <div className="grid gap-x-4 md:grid-cols-2">
          <Field label="نام" required>
            <Input value={v.name} onChange={(e) => set("name", e.target.value)} maxLength={120} />
          </Field>
          <Field label="نوع">
            <Select value={v.vendor_type} onChange={(e) => set("vendor_type", e.target.value)}>
              {vendorTypes.map((t) => (
                <option key={t} value={t}>
                  {vendorTypeLabels[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="وضعیت">
            <Select value={v.status} onChange={(e) => set("status", e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {vendorStatusLabels[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="رنج قیمت (۱ تا ۴)">
            <Select value={v.price_range} onChange={(e) => set("price_range", e.target.value)}>
              <option value="">—</option>
              {[1, 2, 3, 4].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </Select>
          </Field>
        </div>
        <Field label="توضیحات">
          <Textarea value={v.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <div className="grid gap-x-4 md:grid-cols-2">
          <Field label="آدرس">
            <Input value={v.address} onChange={(e) => set("address", e.target.value)} maxLength={300} />
          </Field>
          <Field label="محله">
            <Input value={v.neighborhood} onChange={(e) => set("neighborhood", e.target.value)} maxLength={60} />
          </Field>
          <Field label="عرض جغرافیایی (lat)">
            <Input value={v.latitude} onChange={(e) => set("latitude", e.target.value)} inputMode="decimal" />
          </Field>
          <Field label="طول جغرافیایی (lng)">
            <Input value={v.longitude} onChange={(e) => set("longitude", e.target.value)} inputMode="decimal" />
          </Field>
          <Field label="تلفن">
            <Input value={v.phone} onChange={(e) => set("phone", e.target.value)} maxLength={20} />
          </Field>
          <Field label="اینستاگرام">
            <Input
              value={v.instagram_handle}
              onChange={(e) => set("instagram_handle", e.target.value)}
              maxLength={40}
            />
          </Field>
        </div>
        <Field label="آدرس تصویر اصلی (hero)" hint="با ذخیره، یک رسانه ساخته و به وندور وصل می‌شود.">
          <Input
            value={v.hero_image_url}
            onChange={(e) => set("hero_image_url", e.target.value)}
            placeholder="https://..."
            dir="ltr"
          />
        </Field>
      </div>

      <div className="rounded-xl border border-ink-100 bg-surface p-5">
        <h2 className="mb-3 font-bold text-ink-800">تگ‌ها</h2>
        {grouped.length === 0 && <p className="text-sm text-ink-400">تگی وجود ندارد.</p>}
        <div className="space-y-3">
          {grouped.map(([cat, list]) => (
            <div key={cat}>
              <div className="mb-1.5 text-xs font-semibold text-ink-400">
                {tagCategoryLabels[cat] ?? cat}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {list.map((t) => {
                  const active = v.tag_ids.includes(t.id);
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => toggleTag(t.id)}
                      className={
                        "rounded-full border px-3 py-1 text-sm transition " +
                        (active
                          ? "border-brand-500 bg-brand-50 text-brand-700"
                          : "border-ink-200 bg-surface text-ink-600 hover:border-ink-300")
                      }
                    >
                      {t.name_fa}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
