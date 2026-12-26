import fs from "fs/promises";
import path from "path";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

// ==========================================
// CONFIGURATION
// ==========================================

const APPLICATION_RESUME_UPLOAD_DIR = path.join(
  process.cwd(),
  "uploads",
  "application-resumes",
);

const MAX_FILE_SIZE = 5 * 1024 * 1024;

const ALLOWED_MIME_TYPE = "application/pdf";

const ALLOWED_EXTENSION = ".pdf";

// ==========================================
// UPLOADED FILE TYPE
// ==========================================

interface UploadedFile {
  filename: string;
  originalname: string;
  mimetype: string;
  size: number;
}

// ==========================================
// CREATE APPLICATION RESUME UPLOAD
// EMPLOYEE ONLY
// ==========================================

export async function createApplicationResumeUpload(
  userId: string,
  file: UploadedFile,
) {
  // ========================================
  // STEP 1: VALIDATE FILE
  // ========================================

  if (!file) {
    throw new ApiError(400, "Please upload a PDF resume");
  }

  // ========================================
  // STEP 2: VALIDATE USER
  // ========================================

  if (!userId) {
    await deleteUploadedFile(file.filename);

    throw new ApiError(401, "Authentication required");
  }

  // ========================================
  // STEP 3: VALIDATE FILENAME
  // ========================================

  if (!file.filename || path.basename(file.filename) !== file.filename) {
    throw new ApiError(400, "Invalid uploaded file");
  }

  // ========================================
  // STEP 4: VALIDATE FILE EXTENSION
  // ========================================

  const extension = path.extname(file.originalname).toLowerCase();

  if (extension !== ALLOWED_EXTENSION) {
    await deleteUploadedFile(file.filename);

    throw new ApiError(400, "Only PDF files are allowed");
  }

  // ========================================
  // STEP 5: VALIDATE MIME TYPE
  // ========================================

  if (file.mimetype !== ALLOWED_MIME_TYPE) {
    await deleteUploadedFile(file.filename);

    throw new ApiError(400, "Only PDF files are allowed");
  }

  // ========================================
  // STEP 6: VALIDATE FILE SIZE
  // ========================================

  if (file.size <= 0 || file.size > MAX_FILE_SIZE) {
    await deleteUploadedFile(file.filename);

    throw new ApiError(400, "Resume file must be between 1 byte and 5 MB");
  }

  // ========================================
  // STEP 7: GENERATE FILE URL
  // ========================================

  const fileUrl = `/uploads/application-resumes/${file.filename}`;

  // ========================================
  // STEP 8: SAVE DATABASE RECORD
  // ========================================

  try {
    const resume = await prisma.applicationResumeUpload.create({
      data: {
        userId,
        title: path.parse(file.originalname).name || "Application Resume",
        fileUrl,
      },
      select: {
        id: true,
        title: true,
        fileUrl: true,
        createdAt: true,
      },
    });

    return resume;
  } catch (error) {
    // Database save failed.
    // Remove uploaded file to prevent orphan files.

    await deleteUploadedFile(file.filename);

    throw error;
  }
}

// ==========================================
// DELETE UPLOADED FILE
// ==========================================

async function deleteUploadedFile(filename: string) {
  if (!filename || path.basename(filename) !== filename) {
    return;
  }

  const filePath = path.join(APPLICATION_RESUME_UPLOAD_DIR, filename);

  try {
    await fs.unlink(filePath);
  } catch {
    // Ignore missing file or cleanup errors.
  }
}
