import Link from "next/link";
import { Avatar } from "@/components/ui/Avatar";
import { toFaDigits } from "@/lib/format";
import { cn } from "@/lib/cn";

export type UserRankData = {
  id: string;
  display_name: string | null;
  reputation_score: number;
  reputation_rank?: number | null;
  approved_reviews_count?: number;
  helpful_votes_received?: number;
  badges?: string[];
};

/** Top-3 get a medal disc (gold / silver / bronze from the brand's warm range). */
const medalClass: Record<number, string> = {
  1: "bg-gradient-to-br from-[#FFD36B] to-warning text-[#6B3D00] ring-[#FFE7A8]",
  2: "bg-gradient-to-br from-ink-100 to-ink-300 text-ink-700 ring-ink-100",
  3: "bg-gradient-to-br from-brand-200 to-accent text-white ring-brand-100",
};

export function UserRankCard({ user, rank }: { user: UserRankData; rank: number }) {
  return (
    <Link
      href={`/users/${user.id}`}
      className={cn(
        "group flex items-center gap-3 rounded-2xl border p-3 transition duration-300 hover:-translate-y-0.5 hover:shadow-card",
        rank <= 3 ? "border-brand-200/70 bg-gradient-to-l from-brand-50/70 to-surface" : "border-ink-200/70 bg-surface",
      )}
    >
      <div
        className={cn(
          "flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-extrabold tnum",
          medalClass[rank] ? cn("shadow-sm ring-2", medalClass[rank]) : "text-ink-400",
        )}
      >
        {toFaDigits(rank)}
      </div>
      <Avatar name={user.display_name} size={44} />
      <div className="min-w-0 flex-1">
        <div className="truncate font-semibold text-ink-800">{user.display_name ?? "کاربر جایی‌رو"}</div>
        <div className="mt-0.5 flex gap-3 text-xs text-ink-400">
          <span>{toFaDigits(user.approved_reviews_count ?? 0)} ریویو</span>
          <span>{toFaDigits(user.helpful_votes_received ?? 0)} رأی مفید</span>
        </div>
      </div>
      <div className="shrink-0 text-end">
        <div className="font-bold text-brand-600 tnum">{toFaDigits(user.reputation_score)}</div>
        <div className="text-[10px] text-ink-400">امتیاز</div>
      </div>
    </Link>
  );
}
