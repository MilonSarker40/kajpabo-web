
BEGIN;

-- ==========================================
-- CONVERT EXPERIENCE STRING TO JSON ARRAY
-- ==========================================

ALTER TABLE "skill_services"
ALTER COLUMN "experience" TYPE JSONB
USING (
  CASE
    WHEN "experience" IS NULL
      OR BTRIM("experience") = ''
    THEN '[]'::JSONB
    ELSE jsonb_build_array("experience")
  END
);

-- ==========================================
-- CONVERT EDUCATION STRING TO JSON ARRAY
-- ==========================================

ALTER TABLE "skill_services"
ALTER COLUMN "education" TYPE JSONB
USING (
  CASE
    WHEN "education" IS NULL
      OR BTRIM("education") = ''
    THEN '[]'::JSONB
    ELSE jsonb_build_array("education")
  END
);

-- ==========================================
-- ADD MULTIPLE WORK LOCATIONS
-- ==========================================

ALTER TABLE "skill_services"
ADD COLUMN "workLocations" JSONB;

-- ==========================================
-- MIGRATE EXISTING WORK LOCATION DATA
-- ==========================================

UPDATE "skill_services"
SET "workLocations" = CASE
  WHEN NULLIF(BTRIM("district"), '') IS NOT NULL
    OR NULLIF(BTRIM("location"), '') IS NOT NULL
  THEN jsonb_build_array(
    jsonb_build_object(
      'district', COALESCE("district", ''),
      'location', COALESCE("location", '')
    )
  )
  ELSE '[]'::JSONB
END;

COMMIT;
