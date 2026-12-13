"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Field, Input, Textarea, Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { api } from "@/lib/client/api";
import { eventTypeLabels, eventStatusLabels } from "@/lib/labels";
import { eventTypes } from "@/lib/validation";

export type VendorOption = { id: string; name: string };

export type EventFormValues = {
  id?: string;
  title: string;
  event_type: string;
  status: string;
  vendor_id: string;
  description: string;
  start_time: string; // datetime-local
  end_time: string; // datetime-local
  location_text: string;
  price: string;
  reservation_required: boolean;
  capacity: string;
  cover_image_url: string;
};

const STATUSES = ["draft", "active", "ended", "cancelled", "inactive"] as const;

/** ISO -> "yyyy-MM-ddTHH:mm" in local time for <input type=datetime-local>. */
export function isoToLocalInput(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function EventForm({
  initial,
  vendors,
}: {
  initial?: Partial<EventFormValues>;
  vendors: VendorOption[];
}) {
  const router = useRouter();
  const toast = useToast();
  const [saving, setSaving] = React.useState(false);
  const [v, setV] = React.useState<EventFormValues>({
    title: "",
    event_type: "gathering",
    status: "active",
    vendor_id: "",
    description: "",
    start_time: "",
    end_time: "",
    location_text: "",
    price: "",
    reservation_required: false,
    capacity: "",
    cover_image_url: "",
    ...initial,
  });

  const isEdit = Boolean(v.id);

  function set<K extends keyof EventFormValues>(key: K, value: EventFormValues[K]) {
    setV((s) => ({ ...s, [key]: value }));
  }

  async function save() {
    setSaving(true);
    try {
      const payload = {
        title: v.title,
        event_type: v.event_type,
        status: v.status,
        vendor_id: v.vendor_id || null,
        description: v.description || null,
        start_time: v.start_time ? new Date(v.start_time).toISOString() : "",
        end_time: v.end_time ? new Date(v.end_time).toISOString() : null,
        location_text: v.location_text || null,
        price: v.price ? Number(v.price) : null,
        reservation_required: v.reservation_required,
        capacity: v.capacity ? Number(v.capacity) : null,
        cover_image_url: v.cover_image_url || null,
      };
      if (isEdit) await api.patch(`/admin/events/${v.id}`, payload);
      else await api.post("/admin/events", payload);
      toast.show("ذخیره شد.", "success");
      router.push("/admin/events");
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
        <h1 className="text-xl font-extrabold text-ink-900">{isEdit ? "ویرایش ایونت" : "ایونت جدید"}</h1>
        <div className="flex gap-2">
          <Button variant="ghost" onClick={() => router.push("/admin/events")}>
            انصراف
          </Button>
          <Button loading={saving} onClick={save} disabled={v.title.trim().length < 2 || !v.start_time}>
            ذخیره
          </Button>
        </div>
      </div>

      <div className="rounded-xl border border-ink-100 bg-surface p-5">
        <Field label="عنوان" required>
          <Input value={v.title} onChange={(e) => set("title", e.target.value)} maxLength={140} />
        </Field>
        <div className="grid gap-x-4 md:grid-cols-2">
          <Field label="نوع">
            <Select value={v.event_type} onChange={(e) => set("event_type", e.target.value)}>
              {eventTypes.map((t) => (
                <option key={t} value={t}>
                  {eventTypeLabels[t]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="وضعیت">
            <Select value={v.status} onChange={(e) => set("status", e.target.value)}>
              {STATUSES.map((s) => (
                <option key={s} value={s}>
                  {eventStatusLabels[s]}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="وندور">
            <Select value={v.vendor_id} onChange={(e) => set("vendor_id", e.target.value)}>
              <option value="">— بدون وندور —</option>
              {vendors.map((vd) => (
                <option key={vd.id} value={vd.id}>
                  {vd.name}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="ظرفیت">
            <Input value={v.capacity} onChange={(e) => set("capacity", e.target.value)} inputMode="numeric" />
          </Field>
          <Field label="زمان شروع" required>
            <Input
              type="datetime-local"
              value={v.start_time}
              onChange={(e) => set("start_time", e.target.value)}
            />
          </Field>
          <Field label="زمان پایان">
            <Input
              type="datetime-local"
              value={v.end_time}
              onChange={(e) => set("end_time", e.target.value)}
            />
          </Field>
          <Field label="قیمت (ریال)">
            <Input value={v.price} onChange={(e) => set("price", e.target.value)} inputMode="numeric" />
          </Field>
          <Field label="موقعیت (متن)">
            <Input value={v.location_text} onChange={(e) => set("location_text", e.target.value)} maxLength={300} />
          </Field>
        </div>
        <Field label="توضیحات">
          <Textarea value={v.description} onChange={(e) => set("description", e.target.value)} />
        </Field>
        <Field label="آدرس تصویر کاور" hint="با ذخیره، یک رسانه ساخته و وصل می‌شود.">
          <Input
            value={v.cover_image_url}
            onChange={(e) => set("cover_image_url", e.target.value)}
            placeholder="https://..."
            dir="ltr"
          />
        </Field>
        <label className="flex items-center gap-2 text-sm text-ink-700">
          <input
            type="checkbox"
            checked={v.reservation_required}
            onChange={(e) => set("reservation_required", e.target.checked)}
          />
          رزرو الزامی است
        </label>
      </div>
    </div>
  );
}
