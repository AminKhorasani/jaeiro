"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/client/api";
import { toFaDigits } from "@/lib/format";

export type VendorOption = { id: string; name: string };

export type CollectionFormValues = {
  id?: string;
  title: string;
  description: string;
  is_featured: boolean;
  is_public: boolean;
  sort_order: string;
  cover_image_url: string;
  vendor_ids: string[];
};

export function CollectionForm({
  initial,
  vendors,
}: {
  initial?: Partial<CollectionFormValues>;
  vendors: VendorOption[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [saving, setSaving] = React.useState(false);
  const [search, setSearch] = React.useState("");
  const [v, setV] = React.useState<CollectionFormValues>({
    title: "",
    description: "",
    is_featured: false,
    is_public: true,
    sort_order: "0",
    cover_image_url: "",
    vendor_ids: [],
    ...initial,
  });

  const isEdit = Boolean(v.id);
  const nameById = React.useMemo(() => new Map(vendors.map((x) => [x.id, x.name])), [vendors]);

  function set<K extends keyof CollectionFormValues>(key: K, value: CollectionFormValues[K]) {
    setV((s) => ({ ...s, [key]: value }));
  }

  function addVendor(id: string) {
    if (!id || v.vendor_ids.includes(id)) return;
    set("vendor_ids", [...v.vendor_ids, id]);
  }
  function removeVendor(id: string) {
    set("vendor_ids", v.vendor_ids.filter((x) => x !== id));
  }
  function move(index: number, dir: -1 | 1) {
    const next = [...v.vendor_ids];
    const target = index + dir;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    set("vendor_ids", next);
  }

  const available = vendors.filter(
    (x) => !v.vendor_ids.includes(x.id) && (!search || x.name.includes(search)),
  );

  async function save() {
    setSaving(true);
    try {
      const payload = {
        title: v.title,
        description: v.description || null,
        is_featured: v.is_featured,
        is_public: v.is_public,
        sort_order: v.sort_order ? Number(v.sort_order) : 0,
        cover_image_url: v.cover_image_url || null,
        vendor_ids: v.vendor_ids,
      };
      if (isEdit) await api.patch(`/admin/collections/${v.id}`, payload);
      else await api.post("/admin/collections", payload);
      toast.show("ذخیره شد.", "success");
      router.push("/admin/collections");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-ink-900">
          {isEdit ? "ویرایش کالکشن" : "کالکشن جدید"}
        </h1>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => router.push("/admin/collections")}>
            انصراف
          </Button>
          <Button loading={saving} onClick={save} disabled={v.title.trim().length < 2}>
            ذخیره
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-ink-100 bg-surface p-5">
        <Field label="عنوان" required>
          <Input value={v.title} onChange={(e) => set("title", e.target.value)} maxLength={140} />
        </Field>
        <Field label="توضیحات">
          <Textarea value={v.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <div className="grid gap-x-4 md:grid-cols-2">
          <Field label="ترتیب نمایش">
            <Input value={v.sort_order} onChange={(e) => set("sort_order", e.target.value)} inputMode="numeric" />
          </Field>
          <Field label="آدرس تصویر کاور">
            <Input
              value={v.cover_image_url}
              onChange={(e) => set("cover_image_url", e.target.value)}
              placeholder="https://..."
              dir="ltr"
            />
          </Field>
        </div>
        <div className="flex flex-wrap gap-5">
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={v.is_featured} onChange={(e) => set("is_featured", e.target.checked)} />
            ویژه (featured)
          </label>
          <label className="flex items-center gap-2 text-sm text-ink-700">
            <input type="checkbox" checked={v.is_public} onChange={(e) => set("is_public", e.target.checked)} />
            عمومی (public)
          </label>
        </div>
      </div>

      <div className="rounded-xl border border-ink-100 bg-surface p-5">
        <h2 className="mb-3 font-bold text-ink-800">
          وندورهای کالکشن ({toFaDigits(v.vendor_ids.length)})
        </h2>

        <div className="space-y-2">
          {v.vendor_ids.length === 0 && <p className="text-sm text-ink-400">هنوز وندوری اضافه نشده.</p>}
          {v.vendor_ids.map((id, i) => (
            <div key={id} className="flex items-center justify-between rounded-lg border border-ink-100 px-3 py-2 text-sm">
              <span className="flex items-center gap-2">
                <span className="text-ink-400">{toFaDigits(i + 1)}.</span>
                <span className="font-medium text-ink-800">{nameById.get(id) || id}</span>
              </span>
              <span className="flex items-center gap-1">
                <button type="button" className="rounded px-2 py-1 hover:bg-ink-100" onClick={() => move(i, -1)}>
                  ↑
                </button>
                <button type="button" className="rounded px-2 py-1 hover:bg-ink-100" onClick={() => move(i, 1)}>
                  ↓
                </button>
                <button type="button" className="rounded px-2 py-1 text-danger hover:bg-red-50 dark:bg-red-950/40" onClick={() => removeVendor(id)}>
                  حذف
                </button>
              </span>
            </div>
          ))}
        </div>

        <div className="mt-4 border-t border-ink-100 pt-4">
          <Field label="افزودن وندور">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="جستجوی نام وندور..."
            />
          </Field>
          <div className="max-h-56 space-y-1 overflow-y-auto">
            {available.slice(0, 50).map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => addVendor(x.id)}
                className="block w-full rounded-md px-3 py-1.5 text-right text-sm text-ink-700 hover:bg-brand-50"
              >
                + {x.name}
              </button>
            ))}
            {available.length === 0 && <p className="text-sm text-ink-400">موردی نیست.</p>}
          </div>
        </div>
      </div>
    </div>
  );
}
