-- CreateSchema
CREATE SCHEMA IF NOT EXISTS "public";

-- CreateEnum
CREATE TYPE "user_role" AS ENUM ('user', 'admin', 'super_admin');

-- CreateEnum
CREATE TYPE "user_status" AS ENUM ('active', 'suspended', 'banned', 'deleted');

-- CreateEnum
CREATE TYPE "vendor_type" AS ENUM ('restaurant', 'cafe', 'fast_food', 'juice_ice_cream');

-- CreateEnum
CREATE TYPE "vendor_status" AS ENUM ('active', 'inactive', 'closed', 'archived');

-- CreateEnum
CREATE TYPE "review_experience_type" AS ENUM ('dine_in', 'order', 'date', 'gathering', 'football', 'mafia', 'work_meeting', 'breakfast', 'birthday', 'other');

-- CreateEnum
CREATE TYPE "review_status" AS ENUM ('pending', 'approved', 'rejected', 'flagged', 'deleted');

-- CreateEnum
CREATE TYPE "review_vote_type" AS ENUM ('helpful', 'not_helpful');

-- CreateEnum
CREATE TYPE "event_type" AS ENUM ('football', 'mafia', 'music', 'discount', 'occasion', 'special_menu', 'tasting', 'gathering');

-- CreateEnum
CREATE TYPE "event_status" AS ENUM ('draft', 'active', 'ended', 'cancelled', 'inactive');

-- CreateEnum
CREATE TYPE "event_user_action_type" AS ENUM ('interested', 'going', 'went');

-- CreateEnum
CREATE TYPE "user_vendor_action_type" AS ENUM ('want_to_go', 'visited');

-- CreateEnum
CREATE TYPE "vendor_submission_status" AS ENUM ('pending', 'approved', 'rejected', 'duplicate', 'needs_more_info');

-- CreateEnum
CREATE TYPE "report_entity_type" AS ENUM ('vendor', 'review', 'event', 'collection', 'tag');

-- CreateEnum
CREATE TYPE "report_reason" AS ENUM ('wrong_info', 'closed_place', 'wrong_address', 'wrong_tag', 'inappropriate_review', 'wrong_event', 'inappropriate_content');

-- CreateEnum
CREATE TYPE "report_status" AS ENUM ('open', 'in_progress', 'resolved', 'dismissed');

-- CreateEnum
CREATE TYPE "interest_category" AS ENUM ('general', 'food', 'vibe', 'neighborhood');

-- CreateEnum
CREATE TYPE "tag_category" AS ENUM ('cuisine', 'vibe', 'occasion', 'feature', 'review_sentiment');

-- CreateEnum
CREATE TYPE "chatbot_intent" AS ENUM ('find_date_spot', 'find_football_spot', 'find_mafia_spot', 'find_cheap_spot', 'find_cafe', 'find_burger', 'find_breakfast', 'find_gathering', 'general', 'unknown');

-- CreateTable
CREATE TABLE "users" (
    "id" UUID NOT NULL,
    "phone_number" VARCHAR(15) NOT NULL,
    "phone_verified_at" TIMESTAMPTZ,
    "display_name" VARCHAR(60),
    "username" VARCHAR(30),
    "avatar_media_id" UUID,
    "bio" VARCHAR(280),
    "age_range" VARCHAR(10),
    "city" VARCHAR(50) DEFAULT 'tehran',
    "neighborhood" VARCHAR(60),
    "occupation" VARCHAR(60),
    "role" "user_role" NOT NULL DEFAULT 'user',
    "status" "user_status" NOT NULL DEFAULT 'active',
    "reputation_score" INTEGER NOT NULL DEFAULT 0,
    "reputation_rank" INTEGER,
    "profile_completion" SMALLINT NOT NULL DEFAULT 0,
    "approved_reviews_count" INTEGER NOT NULL DEFAULT 0,
    "helpful_votes_received" INTEGER NOT NULL DEFAULT 0,
    "not_helpful_votes_received" INTEGER NOT NULL DEFAULT 0,
    "approved_submissions_count" INTEGER NOT NULL DEFAULT 0,
    "valid_reports_count" INTEGER NOT NULL DEFAULT 0,
    "last_login_at" TIMESTAMPTZ,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "interests" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(50) NOT NULL,
    "name_fa" VARCHAR(60) NOT NULL,
    "category" "interest_category" NOT NULL,
    "icon" VARCHAR(60),
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "interests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_interests" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "interest_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_interests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendors" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "vendor_type" "vendor_type" NOT NULL,
    "status" "vendor_status" NOT NULL DEFAULT 'active',
    "description" TEXT,
    "address" VARCHAR(300),
    "neighborhood" VARCHAR(60),
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "phone" VARCHAR(20),
    "price_range" SMALLINT,
    "hero_media_id" UUID,
    "instagram_handle" VARCHAR(40),
    "opening_hours" JSONB,
    "avg_rating" DECIMAL(3,2) NOT NULL DEFAULT 0,
    "reviews_count" INTEGER NOT NULL DEFAULT 0,
    "saves_count" INTEGER NOT NULL DEFAULT 0,
    "visited_count" INTEGER NOT NULL DEFAULT 0,
    "want_to_go_count" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tags" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(60) NOT NULL,
    "name_fa" VARCHAR(60) NOT NULL,
    "category" "tag_category" NOT NULL,
    "icon" VARCHAR(60),
    "usage_count" INTEGER NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_tags" (
    "id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "vendor_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "menu_items" (
    "id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "description" VARCHAR(300),
    "price" DECIMAL(12,0),
    "category" VARCHAR(60),
    "media_id" UUID,
    "is_signature" BOOLEAN NOT NULL DEFAULT false,
    "is_available" BOOLEAN NOT NULL DEFAULT true,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "menu_items_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reviews" (
    "id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "rating" SMALLINT NOT NULL,
    "food_rating" SMALLINT,
    "value_rating" SMALLINT,
    "atmosphere_rating" SMALLINT,
    "service_rating" SMALLINT,
    "experience_type" "review_experience_type" NOT NULL,
    "text" TEXT,
    "status" "review_status" NOT NULL DEFAULT 'pending',
    "helpful_votes_count" INTEGER NOT NULL DEFAULT 0,
    "not_helpful_votes_count" INTEGER NOT NULL DEFAULT 0,
    "visited_at" DATE,
    "moderated_by" UUID,
    "moderated_at" TIMESTAMPTZ,
    "rejection_reason" VARCHAR(200),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "reviews_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_tags" (
    "id" UUID NOT NULL,
    "review_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "review_votes" (
    "id" UUID NOT NULL,
    "review_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "vote_type" "review_vote_type" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "review_votes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "events" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "vendor_id" UUID,
    "title" VARCHAR(140) NOT NULL,
    "event_type" "event_type" NOT NULL,
    "status" "event_status" NOT NULL DEFAULT 'draft',
    "description" TEXT,
    "start_time" TIMESTAMPTZ NOT NULL,
    "end_time" TIMESTAMPTZ,
    "location_text" VARCHAR(300),
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "cover_media_id" UUID,
    "price" DECIMAL(12,0),
    "reservation_required" BOOLEAN NOT NULL DEFAULT false,
    "capacity" INTEGER,
    "interested_count" INTEGER NOT NULL DEFAULT 0,
    "going_count" INTEGER NOT NULL DEFAULT 0,
    "went_count" INTEGER NOT NULL DEFAULT 0,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "events_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_tags" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "tag_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "event_tags_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "event_user_actions" (
    "id" UUID NOT NULL,
    "event_id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "action_type" "event_user_action_type" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "event_user_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collections" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(160) NOT NULL,
    "title" VARCHAR(140) NOT NULL,
    "description" TEXT,
    "cover_media_id" UUID,
    "is_featured" BOOLEAN NOT NULL DEFAULT false,
    "is_public" BOOLEAN NOT NULL DEFAULT true,
    "vendors_count" INTEGER NOT NULL DEFAULT 0,
    "saves_count" INTEGER NOT NULL DEFAULT 0,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "created_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_vendors" (
    "id" UUID NOT NULL,
    "collection_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "note" VARCHAR(280),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "collection_vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_vendors" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_collections" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "collection_id" UUID NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_collections_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_vendor_actions" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "action_type" "user_vendor_action_type" NOT NULL,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_vendor_actions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_submissions" (
    "id" UUID NOT NULL,
    "submitted_by" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "vendor_type" "vendor_type" NOT NULL,
    "address" VARCHAR(300),
    "neighborhood" VARCHAR(60),
    "latitude" DECIMAL(10,7),
    "longitude" DECIMAL(10,7),
    "phone" VARCHAR(20),
    "website" VARCHAR(200),
    "instagram_handle" VARCHAR(40),
    "note" TEXT,
    "suggested_tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "user_has_experience" BOOLEAN NOT NULL DEFAULT false,
    "status" "vendor_submission_status" NOT NULL DEFAULT 'pending',
    "created_vendor_id" UUID,
    "duplicate_of_vendor_id" UUID,
    "reviewed_by" UUID,
    "reviewed_at" TIMESTAMPTZ,
    "admin_note" VARCHAR(300),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "vendor_submissions_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reports" (
    "id" UUID NOT NULL,
    "reporter_id" UUID NOT NULL,
    "entity_type" "report_entity_type" NOT NULL,
    "entity_id" UUID NOT NULL,
    "reason" "report_reason" NOT NULL,
    "details" VARCHAR(500),
    "status" "report_status" NOT NULL DEFAULT 'open',
    "is_valid" BOOLEAN,
    "resolved_by" UUID,
    "resolved_at" TIMESTAMPTZ,
    "resolution_note" VARCHAR(300),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "admin_audit_logs" (
    "id" UUID NOT NULL,
    "admin_id" UUID NOT NULL,
    "action" VARCHAR(50) NOT NULL,
    "entity_type" VARCHAR(30) NOT NULL,
    "entity_id" UUID,
    "before" JSONB,
    "after" JSONB,
    "note" VARCHAR(500),
    "ip_address" VARCHAR(64),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "badges" (
    "id" UUID NOT NULL,
    "slug" VARCHAR(40) NOT NULL,
    "name_fa" VARCHAR(60) NOT NULL,
    "description" VARCHAR(200),
    "icon" VARCHAR(60),
    "condition_type" VARCHAR(60) NOT NULL,
    "condition_value" INTEGER NOT NULL,
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,

    CONSTRAINT "badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_badges" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "badge_id" UUID NOT NULL,
    "awarded_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "is_seen" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_badges_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "reputation_ledger" (
    "id" UUID NOT NULL,
    "user_id" UUID NOT NULL,
    "source_type" VARCHAR(30) NOT NULL,
    "source_id" UUID,
    "delta" INTEGER NOT NULL,
    "reason" VARCHAR(200),
    "created_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "reputation_ledger_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "chatbot_prompts" (
    "id" UUID NOT NULL,
    "user_id" UUID,
    "prompt_text" TEXT NOT NULL,
    "detected_intent" "chatbot_intent",
    "suggested_collection_ids" UUID[] DEFAULT ARRAY[]::UUID[],
    "session_id" VARCHAR(64),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "chatbot_prompts_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "media_assets" (
    "id" UUID NOT NULL,
    "owner_type" VARCHAR(20) NOT NULL,
    "owner_id" UUID,
    "url" VARCHAR(500) NOT NULL,
    "storage_key" VARCHAR(300),
    "alt" VARCHAR(200),
    "width" INTEGER,
    "height" INTEGER,
    "mime_type" VARCHAR(50),
    "sort_order" SMALLINT NOT NULL DEFAULT 0,
    "uploaded_by" UUID,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMPTZ NOT NULL,
    "deleted_at" TIMESTAMPTZ,

    CONSTRAINT "media_assets_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otp_requests" (
    "id" UUID NOT NULL,
    "phone_number" VARCHAR(15) NOT NULL,
    "code" VARCHAR(8) NOT NULL,
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "consumed_at" TIMESTAMPTZ,
    "expires_at" TIMESTAMPTZ NOT NULL,
    "ip_address" VARCHAR(64),
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "otp_requests_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "analytics_events" (
    "id" UUID NOT NULL,
    "event_name" VARCHAR(60) NOT NULL,
    "user_id" UUID,
    "anonymous_id" VARCHAR(64),
    "properties" JSONB,
    "created_at" TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "analytics_events_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_phone_number_key" ON "users"("phone_number");

-- CreateIndex
CREATE INDEX "users_reputation_score_idx" ON "users"("reputation_score" DESC);

-- CreateIndex
CREATE INDEX "users_status_idx" ON "users"("status");

-- CreateIndex
CREATE INDEX "users_created_at_idx" ON "users"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "interests_slug_key" ON "interests"("slug");

-- CreateIndex
CREATE INDEX "interests_category_sort_order_idx" ON "interests"("category", "sort_order");

-- CreateIndex
CREATE INDEX "user_interests_user_id_idx" ON "user_interests"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "user_interests_user_id_interest_id_key" ON "user_interests"("user_id", "interest_id");

-- CreateIndex
CREATE UNIQUE INDEX "vendors_slug_key" ON "vendors"("slug");

-- CreateIndex
CREATE INDEX "vendors_vendor_type_status_idx" ON "vendors"("vendor_type", "status");

-- CreateIndex
CREATE INDEX "vendors_status_idx" ON "vendors"("status");

-- CreateIndex
CREATE INDEX "vendors_avg_rating_idx" ON "vendors"("avg_rating" DESC);

-- CreateIndex
CREATE INDEX "vendors_neighborhood_idx" ON "vendors"("neighborhood");

-- CreateIndex
CREATE UNIQUE INDEX "tags_slug_key" ON "tags"("slug");

-- CreateIndex
CREATE INDEX "tags_category_is_active_idx" ON "tags"("category", "is_active");

-- CreateIndex
CREATE INDEX "vendor_tags_tag_id_idx" ON "vendor_tags"("tag_id");

-- CreateIndex
CREATE INDEX "vendor_tags_vendor_id_idx" ON "vendor_tags"("vendor_id");

-- CreateIndex
CREATE UNIQUE INDEX "vendor_tags_vendor_id_tag_id_key" ON "vendor_tags"("vendor_id", "tag_id");

-- CreateIndex
CREATE INDEX "menu_items_vendor_id_sort_order_idx" ON "menu_items"("vendor_id", "sort_order");

-- CreateIndex
CREATE INDEX "reviews_vendor_id_status_idx" ON "reviews"("vendor_id", "status");

-- CreateIndex
CREATE INDEX "reviews_user_id_created_at_idx" ON "reviews"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "reviews_status_created_at_idx" ON "reviews"("status", "created_at");

-- CreateIndex
CREATE INDEX "reviews_experience_type_idx" ON "reviews"("experience_type");

-- CreateIndex
CREATE INDEX "review_tags_tag_id_idx" ON "review_tags"("tag_id");

-- CreateIndex
CREATE UNIQUE INDEX "review_tags_review_id_tag_id_key" ON "review_tags"("review_id", "tag_id");

-- CreateIndex
CREATE INDEX "review_votes_user_id_idx" ON "review_votes"("user_id");

-- CreateIndex
CREATE UNIQUE INDEX "review_votes_review_id_user_id_key" ON "review_votes"("review_id", "user_id");

-- CreateIndex
CREATE UNIQUE INDEX "events_slug_key" ON "events"("slug");

-- CreateIndex
CREATE INDEX "events_status_end_time_idx" ON "events"("status", "end_time");

-- CreateIndex
CREATE INDEX "events_event_type_idx" ON "events"("event_type");

-- CreateIndex
CREATE INDEX "events_vendor_id_idx" ON "events"("vendor_id");

-- CreateIndex
CREATE INDEX "events_start_time_idx" ON "events"("start_time");

-- CreateIndex
CREATE INDEX "event_tags_tag_id_idx" ON "event_tags"("tag_id");

-- CreateIndex
CREATE UNIQUE INDEX "event_tags_event_id_tag_id_key" ON "event_tags"("event_id", "tag_id");

-- CreateIndex
CREATE INDEX "event_user_actions_event_id_action_type_idx" ON "event_user_actions"("event_id", "action_type");

-- CreateIndex
CREATE UNIQUE INDEX "event_user_actions_user_id_event_id_key" ON "event_user_actions"("user_id", "event_id");

-- CreateIndex
CREATE UNIQUE INDEX "collections_slug_key" ON "collections"("slug");

-- CreateIndex
CREATE INDEX "collections_is_featured_sort_order_idx" ON "collections"("is_featured", "sort_order");

-- CreateIndex
CREATE INDEX "collections_created_by_idx" ON "collections"("created_by");

-- CreateIndex
CREATE INDEX "collection_vendors_collection_id_sort_order_idx" ON "collection_vendors"("collection_id", "sort_order");

-- CreateIndex
CREATE INDEX "collection_vendors_vendor_id_idx" ON "collection_vendors"("vendor_id");

-- CreateIndex
CREATE UNIQUE INDEX "collection_vendors_collection_id_vendor_id_key" ON "collection_vendors"("collection_id", "vendor_id");

-- CreateIndex
CREATE INDEX "saved_vendors_user_id_created_at_idx" ON "saved_vendors"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "saved_vendors_user_id_vendor_id_key" ON "saved_vendors"("user_id", "vendor_id");

-- CreateIndex
CREATE INDEX "saved_collections_user_id_created_at_idx" ON "saved_collections"("user_id", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "saved_collections_user_id_collection_id_key" ON "saved_collections"("user_id", "collection_id");

-- CreateIndex
CREATE INDEX "user_vendor_actions_vendor_id_action_type_idx" ON "user_vendor_actions"("vendor_id", "action_type");

-- CreateIndex
CREATE INDEX "user_vendor_actions_user_id_action_type_created_at_idx" ON "user_vendor_actions"("user_id", "action_type", "created_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "user_vendor_actions_user_id_vendor_id_action_type_key" ON "user_vendor_actions"("user_id", "vendor_id", "action_type");

-- CreateIndex
CREATE INDEX "vendor_submissions_status_created_at_idx" ON "vendor_submissions"("status", "created_at");

-- CreateIndex
CREATE INDEX "vendor_submissions_submitted_by_idx" ON "vendor_submissions"("submitted_by");

-- CreateIndex
CREATE INDEX "reports_status_created_at_idx" ON "reports"("status", "created_at");

-- CreateIndex
CREATE INDEX "reports_entity_type_entity_id_idx" ON "reports"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "reports_reporter_id_idx" ON "reports"("reporter_id");

-- CreateIndex
CREATE INDEX "admin_audit_logs_admin_id_created_at_idx" ON "admin_audit_logs"("admin_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "admin_audit_logs_entity_type_entity_id_idx" ON "admin_audit_logs"("entity_type", "entity_id");

-- CreateIndex
CREATE INDEX "admin_audit_logs_action_idx" ON "admin_audit_logs"("action");

-- CreateIndex
CREATE INDEX "admin_audit_logs_created_at_idx" ON "admin_audit_logs"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "badges_slug_key" ON "badges"("slug");

-- CreateIndex
CREATE INDEX "user_badges_user_id_awarded_at_idx" ON "user_badges"("user_id", "awarded_at" DESC);

-- CreateIndex
CREATE UNIQUE INDEX "user_badges_user_id_badge_id_key" ON "user_badges"("user_id", "badge_id");

-- CreateIndex
CREATE INDEX "reputation_ledger_user_id_created_at_idx" ON "reputation_ledger"("user_id", "created_at" DESC);

-- CreateIndex
CREATE INDEX "reputation_ledger_created_at_idx" ON "reputation_ledger"("created_at");

-- CreateIndex
CREATE INDEX "reputation_ledger_source_type_source_id_idx" ON "reputation_ledger"("source_type", "source_id");

-- CreateIndex
CREATE INDEX "chatbot_prompts_detected_intent_idx" ON "chatbot_prompts"("detected_intent");

-- CreateIndex
CREATE INDEX "chatbot_prompts_user_id_idx" ON "chatbot_prompts"("user_id");

-- CreateIndex
CREATE INDEX "chatbot_prompts_created_at_idx" ON "chatbot_prompts"("created_at");

-- CreateIndex
CREATE INDEX "media_assets_owner_type_owner_id_sort_order_idx" ON "media_assets"("owner_type", "owner_id", "sort_order");

-- CreateIndex
CREATE INDEX "media_assets_uploaded_by_idx" ON "media_assets"("uploaded_by");

-- CreateIndex
CREATE INDEX "otp_requests_phone_number_created_at_idx" ON "otp_requests"("phone_number", "created_at" DESC);

-- CreateIndex
CREATE INDEX "analytics_events_event_name_created_at_idx" ON "analytics_events"("event_name", "created_at");

-- CreateIndex
CREATE INDEX "analytics_events_user_id_idx" ON "analytics_events"("user_id");

-- CreateIndex
CREATE INDEX "analytics_events_created_at_idx" ON "analytics_events"("created_at");

-- AddForeignKey
ALTER TABLE "users" ADD CONSTRAINT "users_avatar_media_id_fkey" FOREIGN KEY ("avatar_media_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_interests" ADD CONSTRAINT "user_interests_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_interests" ADD CONSTRAINT "user_interests_interest_id_fkey" FOREIGN KEY ("interest_id") REFERENCES "interests"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_hero_media_id_fkey" FOREIGN KEY ("hero_media_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendors" ADD CONSTRAINT "vendors_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_tags" ADD CONSTRAINT "vendor_tags_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_tags" ADD CONSTRAINT "vendor_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "menu_items" ADD CONSTRAINT "menu_items_media_id_fkey" FOREIGN KEY ("media_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_moderated_by_fkey" FOREIGN KEY ("moderated_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_tags" ADD CONSTRAINT "review_tags_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_tags" ADD CONSTRAINT "review_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_votes" ADD CONSTRAINT "review_votes_review_id_fkey" FOREIGN KEY ("review_id") REFERENCES "reviews"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_votes" ADD CONSTRAINT "review_votes_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_cover_media_id_fkey" FOREIGN KEY ("cover_media_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "events" ADD CONSTRAINT "events_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_tags" ADD CONSTRAINT "event_tags_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_tags" ADD CONSTRAINT "event_tags_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "tags"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_user_actions" ADD CONSTRAINT "event_user_actions_event_id_fkey" FOREIGN KEY ("event_id") REFERENCES "events"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "event_user_actions" ADD CONSTRAINT "event_user_actions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collections" ADD CONSTRAINT "collections_cover_media_id_fkey" FOREIGN KEY ("cover_media_id") REFERENCES "media_assets"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collections" ADD CONSTRAINT "collections_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_vendors" ADD CONSTRAINT "collection_vendors_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_vendors" ADD CONSTRAINT "collection_vendors_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_vendors" ADD CONSTRAINT "saved_vendors_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_vendors" ADD CONSTRAINT "saved_vendors_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_collections" ADD CONSTRAINT "saved_collections_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_collections" ADD CONSTRAINT "saved_collections_collection_id_fkey" FOREIGN KEY ("collection_id") REFERENCES "collections"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_vendor_actions" ADD CONSTRAINT "user_vendor_actions_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_vendor_actions" ADD CONSTRAINT "user_vendor_actions_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_submissions" ADD CONSTRAINT "vendor_submissions_submitted_by_fkey" FOREIGN KEY ("submitted_by") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_submissions" ADD CONSTRAINT "vendor_submissions_created_vendor_id_fkey" FOREIGN KEY ("created_vendor_id") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_submissions" ADD CONSTRAINT "vendor_submissions_duplicate_of_vendor_id_fkey" FOREIGN KEY ("duplicate_of_vendor_id") REFERENCES "vendors"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_submissions" ADD CONSTRAINT "vendor_submissions_reviewed_by_fkey" FOREIGN KEY ("reviewed_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_reporter_id_fkey" FOREIGN KEY ("reporter_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reports" ADD CONSTRAINT "reports_resolved_by_fkey" FOREIGN KEY ("resolved_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "admin_audit_logs" ADD CONSTRAINT "admin_audit_logs_admin_id_fkey" FOREIGN KEY ("admin_id") REFERENCES "users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_badges" ADD CONSTRAINT "user_badges_badge_id_fkey" FOREIGN KEY ("badge_id") REFERENCES "badges"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reputation_ledger" ADD CONSTRAINT "reputation_ledger_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "reputation_ledger" ADD CONSTRAINT "reputation_ledger_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "chatbot_prompts" ADD CONSTRAINT "chatbot_prompts_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "media_assets" ADD CONSTRAINT "media_assets_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "analytics_events" ADD CONSTRAINT "analytics_events_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE SET NULL ON UPDATE CASCADE;

