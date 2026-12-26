/*
  Warnings:

  - A unique constraint covering the columns `[cvId]` on the table `resumes` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "CVTemplate" AS ENUM ('MODERN_PROFESSIONAL', 'CREATIVE', 'ATS_FRIENDLY', 'EXECUTIVE', 'FRESH_GRADUATE', 'ELEGANT');

-- AlterTable
ALTER TABLE "resumes" ADD COLUMN     "cvId" TEXT;

-- CreateTable
CREATE TABLE "cvs" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "template" "CVTemplate" NOT NULL,
    "content" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cvs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "cvs_userId_updatedAt_idx" ON "cvs"("userId", "updatedAt");

-- CreateIndex
CREATE UNIQUE INDEX "resumes_cvId_key" ON "resumes"("cvId");

-- AddForeignKey
ALTER TABLE "resumes" ADD CONSTRAINT "resumes_cvId_fkey" FOREIGN KEY ("cvId") REFERENCES "cvs"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cvs" ADD CONSTRAINT "cvs_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
