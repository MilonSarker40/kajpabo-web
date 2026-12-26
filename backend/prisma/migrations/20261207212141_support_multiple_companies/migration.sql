-- DropIndex
DROP INDEX "companies_userId_key";

-- CreateIndex
CREATE INDEX "companies_userId_idx" ON "companies"("userId");
