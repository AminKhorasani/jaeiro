import { Avatar } from "@/components/ui/Avatar";
import { RatingStars } from "@/components/ui/Rating";
import { Tag, StatusPill, statusTone } from "@/components/ui/Tag";
import { experienceTypeLabels, reviewStatusLabels } from "@/lib/labels";
import { timeAgoFa } from "@/lib/format";
import { ReviewVoteButtons } from "@/components/actions/ReviewVoteButtons";

export type ReviewCardData = {
  id: string;
  rating: number;
  experience_type: string;
  text?: string | null;
  status?: string;
  created_at: string | Date;
  helpful_votes_count: number;
  not_helpful_votes_count: number;
  author?: { id: string; display_name: string | null; reputation_score?: number } | null;
  tags?: string[];
  my_vote?: "helpful" | "not_helpful" | null;
  can_vote?: boolean;
};

export function ReviewCard({ review, showStatus }: { review: ReviewCardData; showStatus?: boolean }) {
  return (
    <div className="card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Avatar name={review.author?.display_name} size={40} />
          <div>
            <div className="font-semibold text-ink-800">{review.author?.display_name ?? "کاربر جایی‌رو"}</div>
            <div className="text-xs text-ink-400">{timeAgoFa(review.created_at)}</div>
          </div>
        </div>
        <div className="flex flex-col items-end gap-1">
          <RatingStars value={review.rating} size="sm" />
          {showStatus && review.status && (
            <StatusPill tone={statusTone(review.status)}>{reviewStatusLabels[review.status] ?? review.status}</StatusPill>
          )}
        </div>
      </div>

      <div className="mt-2.5">
        <Tag className="bg-brand-50 px-2 py-0.5 text-xs text-brand-700">
          {experienceTypeLabels[review.experience_type] ?? review.experience_type}
        </Tag>
      </div>

      {review.text && <p className="mt-2.5 whitespace-pre-line text-[15px] leading-7 text-ink-700">{review.text}</p>}

      {review.tags && review.tags.length > 0 && (
        <div className="mt-2.5 flex flex-wrap gap-1.5">
          {review.tags.map((t) => (
            <Tag key={t} className="px-2 py-0.5 text-xs">
              {t}
            </Tag>
          ))}
        </div>
      )}

      <div className="mt-3 border-t border-ink-100 pt-3">
        <ReviewVoteButtons
          reviewId={review.id}
          initialHelpful={review.helpful_votes_count}
          initialNotHelpful={review.not_helpful_votes_count}
          initialVote={review.my_vote ?? null}
          canVote={review.can_vote ?? true}
        />
      </div>
    </div>
  );
}
