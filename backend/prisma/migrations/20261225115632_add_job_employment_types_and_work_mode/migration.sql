-- CreateEnum
CREATE TYPE "JobEmploymentType" AS ENUM ('FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP', 'FREELANCE', 'TEMPORARY');

-- CreateEnum
CREATE TYPE "JobWorkMode" AS ENUM ('ONSITE', 'REMOTE', 'HYBRID');

-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "employmentTypes" "JobEmploymentType"[] DEFAULT ARRAY[]::"JobEmploymentType"[],
ADD COLUMN     "workMode" "JobWorkMode";

-- CreateIndex
CREATE INDEX "jobs_employmentTypes_idx" ON "jobs" USING GIN ("employmentTypes");

-- CreateIndex
CREATE INDEX "jobs_workMode_district_idx" ON "jobs"("workMode", "district");

-- ==========================================
-- MIGRATE EXISTING EMPLOYMENT TYPES
-- ==========================================

UPDATE "jobs"
SET "employmentTypes" = ARRAY[
    "employmentType"::TEXT::"JobEmploymentType"
]
WHERE "employmentType" IN (
    'FULL_TIME',
    'PART_TIME',
    'CONTRACT',
    'INTERNSHIP',
    'FREELANCE'
);

-- ==========================================
-- MIGRATE EXISTING REMOTE JOBS
-- ==========================================

UPDATE "jobs"
SET "workMode" = 'REMOTE'::"JobWorkMode"
WHERE "employmentType" = 'REMOTE';
