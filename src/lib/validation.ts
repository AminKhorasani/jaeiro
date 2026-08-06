import { z } from "zod";

const enumVals = <T extends readonly [string, ...string[]]>(vals: T) => z.enum(vals);

export const vendorTypes = ["restaurant", "cafe", "fast_food", "juice_ice_cream"] as const;
export const experienceTypes = [
  "dine_in", "order", "date", "gathering", "football", "mafia", "work_meeting", "breakfast", "birthday", "other",
] as const;
export const eventTypes = ["football", "mafia", "music", "discount", "occasion", "special_menu", "tasting", "gathering"] as const;
export const reportEntities = ["vendor", "review", "event", "collection", "tag"] as const;
export const reportReasons = [
  "wrong_info", "closed_place", "wrong_address", "wrong_tag", "inappropriate_review", "wrong_event", "inappropriate_content",
] as const;

// ---- Auth ----
export const requestOtpSchema = z.object({ phone: z.string().min(8).max(20) });
export const verifyOtpSchema = z.object({
  phone: z.string().min(8).max(20),
  code: z.string().min(4).max(8),
});

// ---- Onboarding / profile ----
export const onboardingSchema = z.object({
  display_name: z.string().trim().min(2, "نام نمایشی حداقل ۲ حرف").max(60),
  age_range: z.string().max(10).optional().nullable(),
  city: z.string().max(50).default("tehran"),
  neighborhood: z.string().max(60).optional().nullable(),
  occupation: z.string().max(60).optional().nullable(),
  interest_ids: z.array(z.string().uuid()).min(3, "حداقل ۳ علاقه‌مندی انتخاب کن").max(40),
});

export const updateProfileSchema = onboardingSchema.partial().extend({
  bio: z.string().max(280).optional().nullable(),
});

// ---- Review (5-step form) ----
export const createReviewSchema = z.object({
  vendor_id: z.string().uuid(),
  experience_type: enumVals(experienceTypes),
  rating: z.number().int().min(1).max(5),
  food_rating: z.number().int().min(1).max(5).optional().nullable(),
  value_rating: z.number().int().min(1).max(5).optional().nullable(),
  atmosphere_rating: z.number().int().min(1).max(5).optional().nullable(),
  service_rating: z.number().int().min(1).max(5).optional().nullable(),
  text: z.string().max(2000).optional().nullable(),
  tag_ids: z.array(z.string().uuid()).max(15).default([]),
  visited_at: z.string().optional().nullable(),
});

/**
 * Editing your own review. Every field optional (partial update), but `vendor_id`
 * is deliberately absent — a review cannot be moved to a different vendor.
 */
export const updateReviewSchema = createReviewSchema.omit({ vendor_id: true, tag_ids: true }).partial().extend({
  tag_ids: z.array(z.string().uuid()).max(15).optional(),
});

// ---- Vote ----
export const voteSchema = z.object({ vote_type: z.enum(["helpful", "not_helpful"]) });

// ---- Vendor submission ----
export const vendorSubmissionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  vendor_type: enumVals(vendorTypes),
  address: z.string().max(300).optional().nullable(),
  neighborhood: z.string().max(60).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  website: z.string().max(200).optional().nullable(),
  instagram_handle: z.string().max(40).optional().nullable(),
  note: z.string().max(2000).optional().nullable(),
  suggested_tags: z.array(z.string().max(60)).max(15).default([]),
  user_has_experience: z.boolean().default(false),
});

// ---- Report ----
export const reportSchema = z.object({
  entity_type: enumVals(reportEntities),
  entity_id: z.string().uuid(),
  reason: enumVals(reportReasons),
  details: z.string().max(500).optional().nullable(),
});

// ---- Chatbot prompt ----
export const chatbotPromptSchema = z.object({
  prompt_text: z.string().trim().min(3, "سوالت رو کامل‌تر بنویس").max(500),
  session_id: z.string().max(64).optional().nullable(),
});

// ---- Action toggles ----
export const userVendorActionSchema = z.object({ action_type: z.enum(["want_to_go", "visited"]) });
export const eventActionSchema = z.object({ action_type: z.enum(["interested", "going", "went"]) });

// ---- Admin: vendor ----
export const adminVendorSchema = z.object({
  name: z.string().trim().min(2).max(120),
  vendor_type: enumVals(vendorTypes),
  status: z.enum(["active", "inactive", "closed", "archived"]).default("active"),
  description: z.string().max(5000).optional().nullable(),
  address: z.string().max(300).optional().nullable(),
  neighborhood: z.string().max(60).optional().nullable(),
  latitude: z.number().min(-90).max(90).optional().nullable(),
  longitude: z.number().min(-180).max(180).optional().nullable(),
  phone: z.string().max(20).optional().nullable(),
  price_range: z.number().int().min(1).max(4).optional().nullable(),
  instagram_handle: z.string().max(40).optional().nullable(),
  hero_image_url: z.string().url().optional().nullable(),
  tag_ids: z.array(z.string().uuid()).default([]),
});

// ---- Admin: event ----
export const adminEventSchema = z.object({
  title: z.string().trim().min(2).max(140),
  event_type: enumVals(eventTypes),
  status: z.enum(["draft", "active", "ended", "cancelled", "inactive"]).default("active"),
  vendor_id: z.string().uuid().optional().nullable(),
  description: z.string().max(5000).optional().nullable(),
  start_time: z.string(),
  end_time: z.string().optional().nullable(),
  location_text: z.string().max(300).optional().nullable(),
  price: z.number().min(0).optional().nullable(),
  reservation_required: z.boolean().default(false),
  capacity: z.number().int().min(0).optional().nullable(),
  cover_image_url: z.string().url().optional().nullable(),
});

// ---- Admin: collection ----
export const adminCollectionSchema = z.object({
  title: z.string().trim().min(2).max(140),
  description: z.string().max(5000).optional().nullable(),
  is_featured: z.boolean().default(false),
  is_public: z.boolean().default(true),
  sort_order: z.number().int().default(0),
  cover_image_url: z.string().url().optional().nullable(),
  vendor_ids: z.array(z.string().uuid()).default([]),
});

// ---- Admin: tag ----
export const adminTagSchema = z.object({
  name_fa: z.string().trim().min(1).max(60),
  slug: z.string().trim().min(1).max(60).optional(),
  category: z.enum(["cuisine", "vibe", "occasion", "feature", "review_sentiment"]),
  icon: z.string().max(60).optional().nullable(),
  is_active: z.boolean().default(true),
});

// ---- Admin: moderation actions ----
export const reviewModerationSchema = z.object({
  action: z.enum(["approve", "reject", "flag", "delete"]),
  rejection_reason: z.string().max(200).optional().nullable(),
});

export const submissionModerationSchema = z.object({
  action: z.enum(["approve", "reject", "duplicate", "needs_more_info"]),
  admin_note: z.string().max(300).optional().nullable(),
  duplicate_of_vendor_id: z.string().uuid().optional().nullable(),
});

export const reportModerationSchema = z.object({
  status: z.enum(["open", "in_progress", "resolved", "dismissed"]),
  is_valid: z.boolean().optional().nullable(),
  resolution_note: z.string().max(300).optional().nullable(),
});

export const reputationAdjustSchema = z.object({
  delta: z.number().int().min(-10000).max(10000),
  reason: z.string().min(2).max(200),
});

export type CreateReviewInput = z.infer<typeof createReviewSchema>;
export type VendorSubmissionInput = z.infer<typeof vendorSubmissionSchema>;
export type OnboardingInput = z.infer<typeof onboardingSchema>;
