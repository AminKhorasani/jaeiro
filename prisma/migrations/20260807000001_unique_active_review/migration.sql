-- One ACTIVE review per (user, vendor) — docs/12 Q-2.
--
-- Without this, a user could post the same review repeatedly and collect +10
-- reputation on every approval. The service layer checks this first and returns a
-- friendly "edit your existing review" response; this index is the backstop that
-- makes the rule true even when two requests race.
--
-- "Active" = pending | approved | flagged. A rejected or deleted review frees the
-- slot so the user can write a fresh one, which is why this is a PARTIAL index.
--
-- NOTE: Prisma cannot model partial unique indexes. `prisma migrate dev` will try to
-- generate a DROP for this index because it is absent from schema.prisma — delete
-- that statement from the generated migration. See MIGRATION_NOTES.md §5.

-- Clean up any pre-existing duplicates: keep the newest active review per (user, vendor),
-- and soft-delete the rest so history is preserved rather than destroyed.
WITH ranked AS (
  SELECT id,
         ROW_NUMBER() OVER (
           PARTITION BY user_id, vendor_id
           ORDER BY created_at DESC, id DESC
         ) AS rn
  FROM "reviews"
  WHERE deleted_at IS NULL
    AND status IN ('pending', 'approved', 'flagged')
)
UPDATE "reviews" r
SET status = 'deleted', deleted_at = NOW()
FROM ranked
WHERE r.id = ranked.id AND ranked.rn > 1;

CREATE UNIQUE INDEX "reviews_one_active_per_user_vendor"
  ON "reviews" ("user_id", "vendor_id")
  WHERE deleted_at IS NULL AND status IN ('pending', 'approved', 'flagged');
