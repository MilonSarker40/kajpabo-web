-- CreateTable
CREATE TABLE "employee_reviews" (
    "id" TEXT NOT NULL,
    "applicationId" TEXT NOT NULL,
    "rating" INTEGER NOT NULL,
    "comment" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "employee_reviews_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "employee_reviews_applicationId_key" ON "employee_reviews"("applicationId");

-- CreateIndex
CREATE INDEX "employee_reviews_createdAt_idx" ON "employee_reviews"("createdAt");

-- AddForeignKey
ALTER TABLE "employee_reviews" ADD CONSTRAINT "employee_reviews_applicationId_fkey" FOREIGN KEY ("applicationId") REFERENCES "applications"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Rating must be between 1 and 5.
ALTER TABLE "employee_reviews"
ADD CONSTRAINT "employee_reviews_rating_check"
CHECK ("rating" BETWEEN 1 AND 5);

-- Optional review must contain 1 to 1000 characters.
ALTER TABLE "employee_reviews"
ADD CONSTRAINT "employee_reviews_comment_length_check"
CHECK (
    "comment" IS NULL
    OR char_length("comment") BETWEEN 1 AND 1000
);
