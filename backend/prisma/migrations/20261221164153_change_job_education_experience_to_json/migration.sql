
-- Safely convert existing TEXT values to JSONB.
-- Existing values will be preserved as JSON strings.

ALTER TABLE "jobs"
ALTER COLUMN "education"
TYPE JSONB
USING to_jsonb("education");

ALTER TABLE "jobs"
ALTER COLUMN "experience"
TYPE JSONB
USING to_jsonb("experience");
