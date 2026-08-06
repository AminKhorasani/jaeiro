-- Store OTP codes as a keyed hash (HMAC-SHA256 with AUTH_SECRET) instead of plaintext.
-- See docs/10 D-17 and src/lib/otp.ts.
--
-- Existing rows are discarded rather than migrated: OTP codes live for 120 seconds,
-- so there is nothing of value to preserve, and the plaintext cannot be converted into
-- a keyed hash without re-reading it (which is exactly what we are eliminating).
DELETE FROM "otp_requests";

ALTER TABLE "otp_requests" DROP COLUMN "code";
ALTER TABLE "otp_requests" ADD COLUMN "code_hash" VARCHAR(64) NOT NULL;
