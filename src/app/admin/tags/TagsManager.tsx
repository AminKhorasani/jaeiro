"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { Field, Input, Select } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { StatusPill } from "@/components/ui/Tag";
import { AdminTable, type Column } from "@/components/admin/AdminTable";
import { api } from "@/lib/client/api";
import { tagCategoryLabels, labelOr } from "@/lib/labels";
import { toFaDigits } from "@/lib/format";

export type TagRow = {
  id: string;
  slug: string;
  name_fa: string;
  category: string;
  icon: string | null;
  is_active: boolean;
  usage_count: number;
};

const CATEGORIES = ["cuisine", "vibe", "occasion", "feature", "review_sentiment"] as const;

type Draft = {
  id?: string;
  name_fa: string;
  slug: string;
  category: string;
  icon: string;
  is_active: boolean;
};

const EMPTY: Draft = { name_fa: "", slug: "", category: "cuisine", icon: "", is_active: true };

export function TagsManager({ tags }: { tags: TagRow[] }) {
  const router = useRouter();
  const toast = useToast();
  const [draft, setDraft] = React.useState<Draft | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [busyId, setBusyId] = React.useState<string | null>(null);

  function openNew() {
    setDraft({ ...EMPTY });
  }
  function openEdit(t: TagRow) {
    setDraft({ id: t.id, name_fa: t.name_fa, slug: t.slug, category: t.category, icon: t.icon || "", is_active: t.is_active });
  }

  async function save() {
    if (!draft) return;
    setSaving(true);
    try {
      const payload = {
        name_fa: draft.name_fa,
        slug: draft.slug || undefined,
        category: draft.category,
        icon: draft.icon || null,
        is_active: draft.is_active,
      };
      if (draft.id) await api.patch(`/admin/tags/${draft.id}`, payload);
      else await api.post("/admin/tags", payload);
      toast.show("ذخیره شد.", "success");
      setDraft(null);
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(t: TagRow) {
    setBusyId(t.id);
    try {
      await api.patch(`/admin/tags/${t.id}`, {
        name_fa: t.name_fa,
        slug: t.slug,
        category: t.category,
        icon: t.icon,
        is_active: !t.is_active,
      });
      toast.show("انجام شد.", "success");
      router.refresh();
    } catch (e) {
      toast.show((e as Error).message, "error");
    } finally {
      setBusyId(null);
    }
  }

  const columns: Column<TagRow>[] = [
    { key: "name", header: "نام", render: (t) => t.name_fa },
    { key: "slug", header: "اسلاگ", render: (t) => <span dir="ltr">{t.slug}</span> },
    { key: "cat", header: "دسته", render: (t) => labelOr(tagCategoryLabels, t.category) },
    {
      key: "active",
      header: "فعال",
      render: (t) => (
        <StatusPill tone={t.is_active ? "success" : "neutral"}>{t.is_active ? "فعال" : "غیرفعال"}</StatusPill>
      ),
    },
    { key: "usage", header: "تعداد استفاده", render: (t) => toFaDigits(t.usage_count) },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-extrabold text-ink-900">تگ‌ها</h1>
        <Button size="sm" onClick={openNew}>
          + تگ جدید
        </Button>
      </div>

      <AdminTable
        columns={columns}
        rows={tags}
        rowKey={(t) => t.id}
        emptyLabel="تگی وجود ندارد."
        actions={(t) => (
          <div className="flex gap-2">
            <button className="text-sm text-brand-600 hover:underline" onClick={() => openEdit(t)}>
              ویرایش
            </button>
            <button
              className="text-sm text-ink-500 hover:underline disabled:opacity-50"
              disabled={busyId === t.id}
              onClick={() => toggleActive(t)}
            >
              {t.is_active ? "غیرفعال" : "فعال"}
            </button>
          </div>
        )}
      />

      <Modal
        open={!!draft}
        onClose={() => setDraft(null)}
        title={draft?.id ? "ویرایش تگ" : "تگ جدید"}
        footer={
          <>
            <Button loading={saving} onClick={save} disabled={!draft || draft.name_fa.trim().length < 1}>
              ذخیره
            </Button>
            <Button variant="ghost" onClick={() => setDraft(null)}>
              انصراف
            </Button>
          </>
        }
      >
        {draft && (
          <>
            <Field label="نام فارسی" required>
              <Input value={draft.name_fa} onChange={(e) => setDraft({ ...draft, name_fa: e.target.value })} maxLength={60} />
            </Field>
            <Field label="اسلاگ" hint="اگر خالی باشد از نام ساخته می‌شود.">
              <Input value={draft.slug} onChange={(e) => setDraft({ ...draft, slug: e.target.value })} dir="ltr" maxLength={60} />
            </Field>
            <Field label="دسته">
              <Select value={draft.category} onChange={(e) => setDraft({ ...draft, category: e.target.value })}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {tagCategoryLabels[c]}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="آیکن (اختیاری)">
              <Input value={draft.icon} onChange={(e) => setDraft({ ...draft, icon: e.target.value })} maxLength={60} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-ink-700">
              <input
                type="checkbox"
                checked={draft.is_active}
                onChange={(e) => setDraft({ ...draft, is_active: e.target.checked })}
              />
              فعال
            </label>
          </>
        )}
      </Modal>
    </div>
  );
}
