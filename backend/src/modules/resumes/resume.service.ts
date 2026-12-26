import fs from "fs/promises";
import path from "path";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

import type { Prisma } from "@prisma/client";

// ==========================================
// CONFIGURATION
// ==========================================

const RESUME_UPLOAD_DIR = path.join(process.cwd(), "uploads", "resumes");

const MAX_RESUMES = 10;

// ==========================================
// HELPER: DELETE PHYSICAL FILE
// ==========================================

const removeResumeFile = async (fileUrl: string): Promise<void> => {
  const safeFilename = path.basename(fileUrl);

  if (!safeFilename || safeFilename === "." || safeFilename === "..") {
    return;
  }

  const filePath = path.join(RESUME_UPLOAD_DIR, safeFilename);

  try {
    await fs.unlink(filePath);
  } catch (error) {
    const fileError = error as NodeJS.ErrnoException;

    if (fileError.code !== "ENOENT") {
      throw error;
    }
  }
};

// ==========================================
// HELPER: CHECK EMPLOYEE
// ==========================================

const validateEmployee = async (userId: string) => {
  const user = await prisma.user.findUnique({
    where: {
      id: userId,
    },
    select: {
      id: true,
      role: true,
      status: true,
    },
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.role !== "EMPLOYEE") {
    throw new ApiError(403, "Only employees can manage resumes");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  return user;
};

// ==========================================
// HELPER: GET OWN RESUME
// ==========================================

export const getResumeById = async (userId: string, resumeId: string) => {
  const resume = await prisma.resume.findFirst({
    where: {
      id: resumeId,
      userId,
    },
  });

  if (!resume) {
    throw new ApiError(404, "Resume not found");
  }

  return resume;
};

// ==========================================
// HELPER: CHECK APPLICATION USAGE
// ==========================================

const isResumeUsedInApplications = async (
  userId: string,
  fileUrl: string,
): Promise<boolean> => {
  const count = await prisma.application.count({
    where: {
      employeeId: userId,
      resumeUrl: fileUrl,
    },
  });

  return count > 0;
};

// ==========================================
// CREATE OR UPDATE RESUME
// POST /api/v1/resumes
// ==========================================

export const createResume = async (
  userId: string,
  title: string,
  file: Express.Multer.File,
  cvId?: string,
) => {
  await validateEmployee(userId);

  // ----------------------------------------
  // Validate CV ownership
  // ----------------------------------------

  if (cvId) {
    const cv = await prisma.cV.findFirst({
      where: {
        id: cvId,
        userId,
      },
      select: {
        id: true,
      },
    });

    if (!cv) {
      throw new ApiError(404, "CV not found");
    }
  }

  const fileUrl = `/uploads/resumes/${file.filename}`;

  // ----------------------------------------
  // Find existing CV-linked Resume
  // ----------------------------------------

  const existingResume = cvId
    ? await prisma.resume.findUnique({
        where: {
          cvId,
        },
      })
    : null;

  // ----------------------------------------
  // Update existing Resume
  // ----------------------------------------

  if (existingResume) {
    if (existingResume.userId !== userId) {
      throw new ApiError(403, "You cannot update this resume");
    }

    const previousFileUrl = existingResume.fileUrl;

    const updatedResume = await prisma.resume.update({
      where: {
        id: existingResume.id,
      },
      data: {
        title,
        fileUrl,
      },
    });

    // --------------------------------------
    // Remove previous file only if unused
    // --------------------------------------

    const previousFileUsed = await isResumeUsedInApplications(
      userId,
      previousFileUrl,
    );

    if (!previousFileUsed && previousFileUrl !== fileUrl) {
      try {
        await removeResumeFile(previousFileUrl);
      } catch (error) {
        console.error("Old resume file cleanup failed:", error);
      }
    }

    return updatedResume;
  }

  // ----------------------------------------
  // CREATE NEW RESUME
  // ----------------------------------------

  const resume = await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      const currentCount = await tx.resume.count({
        where: {
          userId,
        },
      });

      if (currentCount >= MAX_RESUMES) {
        throw new ApiError(400, `Maximum ${MAX_RESUMES} resumes are allowed`);
      }

      return tx.resume.create({
        data: {
          userId,
          title,
          fileUrl,
          cvId: cvId ?? null,
          isDefault: currentCount === 0,
        },
      });
    },
  );

  return resume;
};

// ==========================================
// GET MY RESUMES
// GET /api/v1/resumes
// ==========================================

export const getMyResumes = async (userId: string) => {
  await validateEmployee(userId);

  const resumes = await prisma.resume.findMany({
    where: {
      userId,
    },
    orderBy: [
      {
        isDefault: "desc",
      },
      {
        createdAt: "desc",
      },
    ],
  });

  return resumes;
};

// ==========================================
// SET DEFAULT RESUME
// PATCH /api/v1/resumes/:id/default
// ==========================================

export const setDefaultResume = async (userId: string, resumeId: string) => {
  await validateEmployee(userId);

  const resume = await getResumeById(userId, resumeId);

  if (resume.isDefault) {
    return resume;
  }

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    // Remove previous default
    await tx.resume.updateMany({
      where: {
        userId,
        isDefault: true,
      },
      data: {
        isDefault: false,
      },
    });

    // Set selected resume as default
    await tx.resume.update({
      where: {
        id: resumeId,
      },
      data: {
        isDefault: true,
      },
    });
  });

  const updatedResume = await getResumeById(userId, resumeId);

  return updatedResume;
};

// ==========================================
// DELETE RESUME
// DELETE /api/v1/resumes/:id
// ==========================================

export const deleteResume = async (userId: string, resumeId: string) => {
  await validateEmployee(userId);

  const resume = await getResumeById(userId, resumeId);

  // ----------------------------------------
  // Check application usage
  // ----------------------------------------

  const isUsed = await isResumeUsedInApplications(userId, resume.fileUrl);

  if (isUsed) {
    throw new ApiError(
      409,
      "This resume is attached to existing applications and cannot be deleted",
    );
  }

  // ----------------------------------------
  // Delete database record and assign default
  // ----------------------------------------

  await prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    await tx.resume.delete({
      where: {
        id: resumeId,
      },
    });

    if (resume.isDefault) {
      const nextResume = await tx.resume.findFirst({
        where: {
          userId,
        },
        orderBy: {
          createdAt: "desc",
        },
      });

      if (nextResume) {
        await tx.resume.update({
          where: {
            id: nextResume.id,
          },
          data: {
            isDefault: true,
          },
        });
      }
    }
  });

  // ----------------------------------------
  // Delete physical file after DB success
  // ----------------------------------------

  try {
    await removeResumeFile(resume.fileUrl);
  } catch (error) {
    console.error(
      "Resume database record deleted, but physical file cleanup failed:",
      {
        resumeId,
        fileUrl: resume.fileUrl,
        error,
      },
    );
  }

  return {
    id: resume.id,
    message: "Resume deleted successfully",
  };
};
