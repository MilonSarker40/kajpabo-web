-- CreateTable
CREATE TABLE "application_drafts" (
    "id" TEXT NOT NULL,
    "jobId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "formData" JSONB NOT NULL DEFAULT '{}',
    "currentStep" INTEGER NOT NULL DEFAULT 1,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "application_drafts_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "application_drafts_employeeId_updatedAt_idx" ON "application_drafts"("employeeId", "updatedAt");

-- CreateIndex
CREATE INDEX "application_drafts_jobId_idx" ON "application_drafts"("jobId");

-- CreateIndex
CREATE UNIQUE INDEX "application_drafts_jobId_employeeId_key" ON "application_drafts"("jobId", "employeeId");

-- AddForeignKey
ALTER TABLE "application_drafts" ADD CONSTRAINT "application_drafts_jobId_fkey" FOREIGN KEY ("jobId") REFERENCES "jobs"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "application_drafts" ADD CONSTRAINT "application_drafts_employeeId_fkey" FOREIGN KEY ("employeeId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
