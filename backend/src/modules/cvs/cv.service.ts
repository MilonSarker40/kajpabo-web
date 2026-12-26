import fs from "fs/promises";
import path from "path";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

import type { Prisma } from "@prisma/client";
import type { CreateCVInput, UpdateCVInput } from "./cv.types";

// ==========================================
// CONFIGURATION
// ==========================================

const MAX_CVS = 10;

const RESUME_UPLOAD_DIR = path.join(process.cwd(), "uploads", "resumes");

// ==========================================
// HELPER: REMOVE RESUME FILE
// ==========================================

const removeResumeFile = async (fileUrl: string): Promise<void> => {
  try {
    const pathname = new URL(fileUrl, "http://localhost").pathname;

    const filename = path.basename(pathname);

    if (!filename || filename === "." || filename === "..") {
      return;
    }

    const filePath = path.join(RESUME_UPLOAD_DIR, filename);

    await fs.unlink(filePath);
  } catch (error) {
    const fileError = error as NodeJS.ErrnoException;

    if (fileError.code !== "ENOENT") {
      console.error("Resume file cleanup failed:", error);
    }
  }
};

// ==========================================
// HELPER: VALIDATE EMPLOYEE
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
    throw new ApiError(403, "Only employees can manage CVs");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  return user;
};

// ==========================================
// HELPER: GET OWN CV
// ==========================================

export const getCVById = async (userId: string, cvId: string) => {
  const cv = await prisma.cV.findFirst({
    where: {
      id: cvId,
      userId,
    },
    include: {
      resume: true,
    },
  });

  if (!cv) {
    throw new ApiError(404, "CV not found");
  }

  return cv;
};

// ==========================================
// CREATE CV
// POST /api/v1/cvs
// ==========================================

export const createCV = async (userId: string, data: CreateCVInput) => {
  await validateEmployee(userId);

  return prisma.$transaction(async (tx: Prisma.TransactionClient) => {
    const currentCount = await tx.cV.count({
      where: {
        userId,
      },
    });

    if (currentCount >= MAX_CVS) {
      throw new ApiError(400, `Maximum ${MAX_CVS} CVs are allowed`);
    }

    const cv = await tx.cV.create({
      data: {
        userId,
        title: data.title,
        template: data.template,
        content: data.content as unknown as Prisma.InputJsonValue,
      },
    });

    return cv;
  });
};

// ==========================================
// GET MY CVS
// GET /api/v1/cvs
// ==========================================

export const getMyCVs = async (userId: string) => {
  await validateEmployee(userId);

  return prisma.cV.findMany({
    where: {
      userId,
    },
    include: {
      resume: true,
    },
    orderBy: {
      updatedAt: "desc",
    },
  });
};

// ==========================================
// GET SINGLE CV
// GET /api/v1/cvs/:id
// ==========================================

export const getMyCVById = async (userId: string, cvId: string) => {
  await validateEmployee(userId);

  return getCVById(userId, cvId);
};

// ==========================================
// UPDATE CV
// PATCH /api/v1/cvs/:id
// ==========================================

export const updateCV = async (
  userId: string,
  cvId: string,
  data: UpdateCVInput,
) => {
  await validateEmployee(userId);

  await getCVById(userId, cvId);

  const updateData: Prisma.CVUpdateInput = {
    ...(data.title !== undefined && {
      title: data.title,
    }),

    ...(data.template !== undefined && {
      template: data.template,
    }),

    ...(data.content !== undefined && {
      content: data.content as unknown as Prisma.InputJsonValue,
    }),
  };

  return prisma.cV.update({
    where: {
      id: cvId,
    },
    data: updateData,
    include: {
      resume: true,
    },
  });
};

// ==========================================
// DELETE CV
// DELETE /api/v1/cvs/:id
// ==========================================

export const deleteCV = async (userId: string, cvId: string) => {
  await validateEmployee(userId);

  const cv = await getCVById(userId, cvId);

  const result = await prisma.$transaction(
    async (tx: Prisma.TransactionClient) => {
      let fileToDelete: string | null = null;
      let resumePreserved = false;

      if (cv.resume) {
        const applicationCount = await tx.application.count({
          where: {
            employeeId: userId,
            resumeUrl: cv.resume.fileUrl,
          },
        });

        if (applicationCount > 0) {
          // Preserve Resume because an application uses it.
          // Detach Resume from CV.

          await tx.resume.update({
            where: {
              id: cv.resume.id,
            },
            data: {
              cvId: null,
            },
          });

          resumePreserved = true;
        } else {
          // Delete unused Resume.

          await tx.resume.delete({
            where: {
              id: cv.resume.id,
            },
          });

          fileToDelete = cv.resume.fileUrl;

          // Promote another Resume if necessary.

          if (cv.resume.isDefault) {
            const nextResume = await tx.resume.findFirst({
              where: {
                userId,
              },
              orderBy: {
                createdAt: "desc",
              },
              select: {
                id: true,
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
        }
      }

      // Delete CV record.

      await tx.cV.delete({
        where: {
          id: cvId,
        },
      });

      return {
        fileToDelete,
        resumePreserved,
      };
    },
  );

  // Delete physical file only after DB transaction succeeds.

  if (result.fileToDelete) {
    await removeResumeFile(result.fileToDelete);
  }

  return {
    id: cv.id,

    message: result.resumePreserved
      ? "CV deleted successfully. Its linked Resume was preserved because it is used in an application."
      : "CV deleted successfully",
  };
};
