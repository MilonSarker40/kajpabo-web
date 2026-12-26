/*
  Warnings:

  - The values [JOB_SEEKER,EMPLOYER] on the enum `UserRole` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `applicantId` on the `applications` table. All the data in the column will be lost.
  - You are about to drop the column `employerNote` on the `applications` table. All the data in the column will be lost.
  - You are about to drop the column `category` on the `jobs` table. All the data in the column will be lost.
  - You are about to drop the column `employerId` on the `jobs` table. All the data in the column will be lost.
  - You are about to drop the column `resumeUrl` on the `profiles` table. All the data in the column will be lost.
  - You are about to drop the column `ownerId` on the `projects` table. All the data in the column will be lost.
  - You are about to drop the column `applicantId` on the `proposals` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[jobId,employeeId]` on the table `applications` will be added. If there are existing duplicate values, this will fail.
  - A unique constraint covering the columns `[projectId,employeeId]` on the table `proposals` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `employeeId` to the `applications` table without a default value. This is not possible if the table is not empty.
  - Added the required column `clientId` to the `jobs` table without a default value. This is not possible if the table is not empty.
  - Added the required column `purpose` to the `otp_challenges` table without a default value. This is not possible if the table is not empty.
  - Added the required column `clientId` to the `projects` table without a default value. This is not possible if the table is not empty.
  - Added the required column `employeeId` to the `proposals` table without a default value. This is not possible if the table is not empty.
  - Made the column `email` on table `users` required. This step will fail if there are existing NULL values in that column.
  - Made the column `password` on table `users` required. This step will fail if there are existing NULL values in that column.

*/
-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('REGISTER', 'PASSWORD_RESET');

-- AlterEnum
ALTER TYPE "ApplicationStatus" ADD VALUE 'INTERVIEW';

-- AlterEnum
ALTER TYPE "HireRequestStatus" ADD VALUE 'COMPLETED';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'SERVICE_UPDATE';
ALTER TYPE "NotificationType" ADD VALUE 'PROJECT_UPDATE';

-- AlterEnum
ALTER TYPE "ProjectStatus" ADD VALUE 'PENDING';

-- AlterEnum
BEGIN;
CREATE TYPE "UserRole_new" AS ENUM ('ADMIN', 'CLIENT', 'EMPLOYEE');
ALTER TABLE "public"."users" ALTER COLUMN "role" DROP DEFAULT;
ALTER TABLE "users" ALTER COLUMN "role" TYPE "UserRole_new" USING ("role"::text::"UserRole_new");
ALTER TYPE "UserRole" RENAME TO "UserRole_old";
ALTER TYPE "UserRole_new" RENAME TO "UserRole";
DROP TYPE "public"."UserRole_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "applications" DROP CONSTRAINT "applications_applicantId_fkey";

-- DropForeignKey
ALTER TABLE "content_reports" DROP CONSTRAINT "content_reports_reporterId_fkey";

-- DropForeignKey
ALTER TABLE "hire_requests" DROP CONSTRAINT "hire_requests_receiverId_fkey";

-- DropForeignKey
ALTER TABLE "hire_requests" DROP CONSTRAINT "hire_requests_senderId_fkey";

-- DropForeignKey
ALTER TABLE "jobs" DROP CONSTRAINT "jobs_employerId_fkey";

-- DropForeignKey
ALTER TABLE "messages" DROP CONSTRAINT "messages_senderId_fkey";

-- DropForeignKey
ALTER TABLE "projects" DROP CONSTRAINT "projects_ownerId_fkey";

-- DropForeignKey
ALTER TABLE "proposals" DROP CONSTRAINT "proposals_applicantId_fkey";

-- DropIndex
DROP INDEX "admin_audit_logs_adminId_idx";

-- DropIndex
DROP INDEX "admin_audit_logs_createdAt_idx";

-- DropIndex
DROP INDEX "applications_applicantId_idx";

-- DropIndex
DROP INDEX "applications_jobId_applicantId_key";

-- DropIndex
DROP INDEX "content_reports_reporterId_idx";

-- DropIndex
DROP INDEX "content_reports_reviewerId_idx";

-- DropIndex
DROP INDEX "content_reports_status_idx";

-- DropIndex
DROP INDEX "hire_requests_createdAt_idx";

-- DropIndex
DROP INDEX "hire_requests_skillServiceId_idx";

-- DropIndex
DROP INDEX "jobs_category_idx";

-- DropIndex
DROP INDEX "jobs_createdAt_idx";

-- DropIndex
DROP INDEX "jobs_district_idx";

-- DropIndex
DROP INDEX "jobs_employerId_idx";

-- DropIndex
DROP INDEX "jobs_employmentType_idx";

-- DropIndex
DROP INDEX "jobs_status_idx";

-- DropIndex
DROP INDEX "messages_conversationId_readAt_idx";

-- DropIndex
DROP INDEX "messages_senderId_idx";

-- DropIndex
DROP INDEX "notifications_userId_createdAt_idx";

-- DropIndex
DROP INDEX "notifications_userId_readAt_idx";

-- DropIndex
DROP INDEX "otp_challenges_phone_createdAt_idx";

-- DropIndex
DROP INDEX "projects_category_idx";

-- DropIndex
DROP INDEX "projects_createdAt_idx";

-- DropIndex
DROP INDEX "projects_ownerId_idx";

-- DropIndex
DROP INDEX "projects_status_idx";

-- DropIndex
DROP INDEX "proposals_applicantId_idx";

-- DropIndex
DROP INDEX "proposals_projectId_applicantId_key";

-- DropIndex
DROP INDEX "refresh_tokens_userId_idx";

-- DropIndex
DROP INDEX "skill_services_category_idx";

-- DropIndex
DROP INDEX "skill_services_createdAt_idx";

-- DropIndex
DROP INDEX "skill_services_status_idx";

-- DropIndex
DROP INDEX "users_role_idx";

-- DropIndex
DROP INDEX "users_status_idx";

-- AlterTable
ALTER TABLE "applications" DROP COLUMN "applicantId",
DROP COLUMN "employerNote",
ADD COLUMN     "clientNote" TEXT,
ADD COLUMN     "employeeId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "jobs" DROP COLUMN "category",
DROP COLUMN "employerId",
ADD COLUMN     "categoryId" TEXT,
ADD COLUMN     "clientId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "otp_challenges" ADD COLUMN     "purpose" "OtpPurpose" NOT NULL;

-- AlterTable
ALTER TABLE "profiles" DROP COLUMN "resumeUrl",
ADD COLUMN     "availability" TEXT,
ADD COLUMN     "draftData" JSONB,
ADD COLUMN     "portfolioUrl" TEXT;

-- AlterTable
ALTER TABLE "projects" DROP COLUMN "ownerId",
ADD COLUMN     "clientId" TEXT NOT NULL,
ADD COLUMN     "rejectionReason" TEXT;

-- AlterTable
ALTER TABLE "proposals" DROP COLUMN "applicantId",
ADD COLUMN     "employeeId" TEXT NOT NULL;

-- AlterTable
ALTER TABLE "skill_services" ADD COLUMN     "deliveryDays" INTEGER,
ADD COLUMN     "fixedPrice" DECIMAL(12,2);

-- AlterTable
ALTER TABLE "users" ADD COLUMN     "avatarUrl" TEXT,
ALTER COLUMN "email" SET NOT NULL,
ALTER COLUMN "password" SET NOT NULL,
ALTER COLUMN "role" DROP DEFAULT;

-- CreateTable
CREATE TABLE "companies" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "description" TEXT,
    "website" TEXT,
    "logoUrl" TEXT,
    "industry" TEXT,
    "size" TEXT,
    "address" TEXT,
    "district" TEXT,
    "verified" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "companies_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "job_categories" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "job_categories_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "saved_jobs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "saved_jobs_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "service_portfolios" (
    "id" TEXT NOT NULL,
    "serviceId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "projectUrl" TEXT,
    "imageUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "service_portfolios_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "resumes" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "resumes_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "companies_userId_key" ON "companies"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "companies_slug_key" ON "companies"("slug");

-- CreateIndex
CREATE INDEX "companies_name_idx" ON "companies"("name");

-- CreateIndex
CREATE UNIQUE INDEX "job_categories_name_key" ON "job_categories"("name");

-- CreateIndex
CREATE UNIQUE INDEX "job_categories_slug_key" ON "job_categories"("slug");

-- CreateIndex
CREATE INDEX "saved_jobs_userId_createdAt_idx" ON "saved_jobs"("userId", "createdAt");

-- CreateIndex
CREATE UNIQUE INDEX "saved_jobs_userId_jobId_key" ON "saved_jobs"("userId", "jobId");

-- CreateIndex
CREATE INDEX "service_portfolios_serviceId_idx" ON "service_portfolios"("serviceId");

-- CreateIndex
CREATE INDEX "resumes_userId_idx" ON "resumes"("userId");

-- CreateIndex
CREATE INDEX "admin_audit_logs_adminId_createdAt_idx" ON "admin_audit_logs"("adminId", "createdAt");

-- CreateIndex
CREATE INDEX "applications_employeeId_idx" ON "applications"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "applications_jobId_employeeId_key" ON "applications"("jobId", "employeeId");

-- CreateIndex
CREATE INDEX "content_reports_status_createdAt_idx" ON "content_reports"("status", "createdAt");

-- CreateIndex
CREATE INDEX "jobs_clientId_idx" ON "jobs"("clientId");

-- CreateIndex
CREATE INDEX "jobs_status_createdAt_idx" ON "jobs"("status", "createdAt");

-- CreateIndex
CREATE INDEX "jobs_categoryId_district_employmentType_idx" ON "jobs"("categoryId", "district", "employmentType");

-- CreateIndex
CREATE INDEX "notifications_userId_readAt_createdAt_idx" ON "notifications"("userId", "readAt", "createdAt");

-- CreateIndex
CREATE INDEX "otp_challenges_phone_purpose_createdAt_idx" ON "otp_challenges"("phone", "purpose", "createdAt");

-- CreateIndex
CREATE INDEX "projects_clientId_idx" ON "projects"("clientId");

-- CreateIndex
CREATE INDEX "projects_status_category_idx" ON "projects"("status", "category");

-- CreateIndex
CREATE INDEX "proposals_employeeId_idx" ON "proposals"("employeeId");

-- CreateIndex
CREATE UNIQUE INDEX "proposals_projectId_employeeId_key" ON "proposals"("projectId", "employeeId");

-- CreateIndex
CREATE INDEX "refresh_tokens_userId_revokedAt_idx" ON "refresh_tokens"("userId", "revokedAt");

-- CreateIndex
CREATE INDEX "skill_services_status_category_idx" ON "skill_services"("status", "category");

-- CreateIndex
CREATE INDEX "users_role_status_idx" ON "users"("role", "status");

-- AddForeignKey
ALTER TABLE "companies" ADD CONSTRAINT "companies_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "jobs" ADD CONSTRAINT "jobs_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "job_categories"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "applications" ADD CONSTRAINT "applications_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_jobs" ADD CONSTRAINT "saved_jobs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "saved_jobs" ADD CONSTRAINT "saved_jobs_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "projects" ADD CONSTRAINT "projects_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proposals" ADD CONSTRAINT "proposals_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "service_portfolios" ADD CONSTRAINT "service_portfolios_serviceId_fkey" FOREIGN KEY ("serviceId") REFERENCES "skill_services"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hire_requests" ADD CONSTRAINT "hire_requests_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hire_requests" ADD CONSTRAINT "hire_requests_receiverId_fkey" FOREIGN KEY ("receiverId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "resumes" ADD CONSTRAINT "resumes_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_senderId_fkey" FOREIGN KEY ("senderId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "content_reports" ADD CONSTRAINT "content_reports_reporterId_fkey" FOREIGN KEY ("reporterId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
