import type { User } from "@prisma/client";

/**
 * Public/private field policy (docs/10 §1).
 * phone_number, exact age, occupation, neighborhood, last_login -> PRIVATE (never public).
 * display_name, username, city, reputation, rank, badges counts -> public.
 */
export type PublicUser = {
  id: string;
  display_name: string | null;
  username: string | null;
  city: string | null;
  bio: string | null;
  reputation_score: number;
  reputation_rank: number | null;
  approved_reviews_count: number;
  helpful_votes_received: number;
  created_at: Date;
};

export function toPublicUser(u: User): PublicUser {
  return {
    id: u.id,
    display_name: u.display_name,
    username: u.username,
    city: u.city,
    bio: u.bio,
    reputation_score: u.reputation_score,
    reputation_rank: u.reputation_rank,
    approved_reviews_count: u.approved_reviews_count,
    helpful_votes_received: u.helpful_votes_received,
    created_at: u.created_at,
  };
}

/** The current user's own profile — includes private-but-self fields, still excludes nothing sensitive to others. */
export function toSelfUser(u: User) {
  return {
    ...toPublicUser(u),
    phone_number: u.phone_number, // only ever returned to the owner
    age_range: u.age_range,
    neighborhood: u.neighborhood,
    occupation: u.occupation,
    role: u.role,
    status: u.status,
    profile_completion: u.profile_completion,
  };
}
