-- AlterTable
ALTER TABLE "jobs" ADD COLUMN     "skills" TEXT[] DEFAULT ARRAY[]::TEXT[];
