-- CreateEnum
CREATE TYPE "ServicePricingType" AS ENUM ('HOURLY', 'FIXED', 'NEGOTIABLE');

-- CreateEnum
CREATE TYPE "ServiceWorkMode" AS ENUM ('REMOTE', 'ONSITE', 'HYBRID');

-- AlterTable
ALTER TABLE "skill_services" ADD COLUMN     "coverImageUrl" TEXT,
ADD COLUMN     "deliverables" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "district" TEXT,
ADD COLUMN     "isNegotiable" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "languages" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "pausedAt" TIMESTAMP(3),
ADD COLUMN     "pricingType" "ServicePricingType",
ADD COLUMN     "publishedAt" TIMESTAMP(3),
ADD COLUMN     "requirements" TEXT[] DEFAULT ARRAY[]::TEXT[],
ADD COLUMN     "workMode" "ServiceWorkMode";

-- CreateIndex
CREATE INDEX "skill_services_workMode_district_idx" ON "skill_services"("workMode", "district");

-- CreateIndex
CREATE INDEX "skill_services_createdAt_idx" ON "skill_services"("createdAt");
