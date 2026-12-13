"use client";

import * as React from "react";
import { api } from "@/lib/client/api";
import { Button } from "@/components/ui/Button";
import { Textarea } from "@/components/ui/form";
import { useToast } from "@/components/ui/Toast";
import { CollectionCard, type CollectionCardData } from "@/components/cards/CollectionCard";

type SuggestedCollection = {
  slug: string;
  title: string;
  description?: string | null;
  image?: string | null;
};

type ChatbotResponse = {
  intent: string;
  suggested_collections: SuggestedCollection[];
};

const EXAMPLES = ["برای دیت کجا برم؟", "یه کافه دنج می‌خوام", "جای ارزون برای دورهمی", "کجا فوتبال نشون می‌دن؟"];

/**
 * Stable per-browser id for anonymous prompts. Gives the API something to rate-limit
 * against when there is no logged-in user, and lets us group a visitor's prompts as
 * training data later without storing anything identifying.
 */
function sessionId(): string {
  const KEY = "jaeiro_chat_session";
  try {
    let id = window.localStorage.getItem(KEY);
    if (!id) {
      id = crypto.randomUUID();
      window.localStorage.setItem(KEY, id);
    }
    return id;
  } catch {
    // Private mode / storage disabled — fall back to a per-page-load id.
    return crypto.randomUUID();
  }
}

export function ChatbotForm({ featured }: { featured: CollectionCardData[] }) {
  const toast = useToast();
  const [prompt, setPrompt] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [result, setResult] = React.useState<ChatbotResponse | null>(null);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    const text = prompt.trim();
    if (text.length < 3) {
      toast.show("سؤالت رو کامل‌تر بنویس.", "error");
      return;
    }
    setBusy(true);
    try {
      const res = await api.post<ChatbotResponse>("/chatbot/prompts", {
        prompt_text: text,
        session_id: sessionId(),
      });
      setResult(res);
    } catch (err) {
      toast.show((err as Error).message, "error");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <form onSubmit={onSubmit} className="card p-4 sm:p-5">
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="مثلاً: برای دیت کجا برم؟"
          maxLength={500}
          className="min-h-20"
        />
        <div className="mt-3 flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setPrompt(ex)}
              className="chip border-ink-200 bg-surface text-ink-600 hover:border-brand-300 hover:text-brand-700"
            >
              {ex}
            </button>
          ))}
        </div>
        <div className="mt-4">
          <Button type="submit" loading={busy} size="lg" className="w-full sm:w-auto">
            بپرس
          </Button>
        </div>
      </form>

      {/* Result */}
      {result && (
        <div className="mt-8">
          <div className="rounded-xl border border-leaf-200 bg-leaf-50/60 px-4 py-3 text-sm leading-7 text-ink-700">
            سؤالت رو ذخیره کردیم — وقتی دستیار آماده شد بهت خبر می‌دیم. مرسی که کمک می‌کنی جایی‌رو بهتر
            بشه 🙏
          </div>
          {result.suggested_collections.length > 0 && (
            <div className="mt-5">
              <h2 className="mb-3 text-lg font-extrabold text-ink-900">
                فعلاً این کالکشن‌ها به دردت می‌خوره:
              </h2>
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                {result.suggested_collections.map((c) => (
                  <CollectionCard key={c.slug} collection={c} />
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Featured collections (shown by default) */}
      {featured.length > 0 && (
        <div className="mt-10">
          <h2 className="mb-3 text-lg font-extrabold text-ink-900">کالکشن‌های منتخب</h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {featured.map((c) => (
              <CollectionCard key={c.slug} collection={c} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
