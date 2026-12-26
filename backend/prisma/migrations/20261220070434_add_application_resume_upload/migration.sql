-- CreateTable
CREATE TABLE "application_resume_uploads" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "fileUrl" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "application_resume_uploads_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "application_resume_uploads_userId_idx" ON "application_resume_uploads"("userId");

-- CreateIndex
CREATE INDEX "application_resume_uploads_createdAt_idx" ON "application_resume_uploads"("createdAt");

-- AddForeignKey
ALTER TABLE "application_resume_uploads" ADD CONSTRAINT "application_resume_uploads_userId_fkey" FOREIGN KEY ("userId") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
