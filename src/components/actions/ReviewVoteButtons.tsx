"use client";
import * as React from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/client/api";
import { useToast } from "@/components/ui/Toast";
import { cn } from "@/lib/cn";
import { toFaDigits } from "@/lib/format";

type Vote = "helpful" | "not_helpful" | null;

export function ReviewVoteButtons({
  reviewId,
  initialHelpful,
  initialNotHelpful,
  initialVote,
  canVote = true,
}: {
  reviewId: string;
  initialHelpful: number;
  initialNotHelpful: number;
  initialVote: Vote;
  canVote?: boolean;
}) {
  const router = useRouter();
  const toast = useToast();
  const [helpful, setHelpful] = React.useState(initialHelpful);
  const [notHelpful, setNotHelpful] = React.useState(initialNotHelpful);
  const [vote, setVote] = React.useState<Vote>(initialVote);
  const [busy, setBusy] = React.useState(false);

  async function cast(next: "helpful" | "not_helpful") {
    if (!canVote || busy) return;
    setBusy(true);
    try {
      const data = await api.post<{ helpful_votes_count: number; not_helpful_votes_count: number; my_vote: Vote }>(
        `/reviews/${reviewId}/votes`,
        { vote_type: next },
      );
      setHelpful(data.helpful_votes_count);
      setNotHelpful(data.not_helpful_votes_count);
      setVote(data.my_vote);
    } catch (e) {
      const err = e as Error & { status?: number };
      if (err.status === 401) {
        toast.show("برای رأی دادن باید وارد شوی.", "info");
        router.push(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      } else {
        toast.show(err.message, "error");
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-ink-400">این ریویو مفید بود؟</span>
      <button
        onClick={() => cast("helpful")}
        disabled={!canVote || busy}
        className={cn(
          "chip px-2.5 py-1",
          vote === "helpful" ? "border-leaf-500 bg-leaf-50 text-leaf-700" : "border-ink-200 text-ink-600",
          !canVote && "opacity-50",
        )}
      >
        👍 مفید ({toFaDigits(helpful)})
      </button>
      <button
        onClick={() => cast("not_helpful")}
        disabled={!canVote || busy}
        className={cn(
          "chip px-2.5 py-1",
          vote === "not_helpful" ? "border-danger bg-red-50 dark:bg-red-950/40 text-danger" : "border-ink-200 text-ink-600",
          !canVote && "opacity-50",
        )}
      >
        👎 ({toFaDigits(notHelpful)})
      </button>
    </div>
  );
}
