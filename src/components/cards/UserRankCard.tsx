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

const medal = (rank: number) => (rank === 1 ? "🥇" : rank === 2 ? "🥈" : rank === 3 ? "🥉" : null);

export function UserRankCard({ user, rank }: { user: UserRankData; rank: number }) {
  const m = medal(rank);
  return (
    <Link
      href={`/users/${user.id}`}
      className={cn(
        "flex items-center gap-3 rounded-lg border p-3 transition hover:bg-ink-50",
        rank <= 3 ? "border-brand-200 bg-brand-50/40" : "border-ink-100 bg-white",
      )}
    >
      <div className="w-7 shrink-0 text-center text-lg font-bold text-ink-500">{m ?? toFaDigits(rank)}</div>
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
