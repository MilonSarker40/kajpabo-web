import type { Response, NextFunction } from "express";

import fs from "fs/promises";
import path from "path";

import type { AuthenticatedRequest } from "./resume.types";

import { createResumeSchema, resumeIdSchema } from "./resume.validation";

import * as resumeService from "./resume.service";

import { ApiError } from "../../utils/api-error";

// ==========================================
// HELPER: REMOVE UPLOADED FILE
// ==========================================

const removeUploadedFile = async (filename?: string): Promise<void> => {
  if (!filename) return;

  const safeFilename = path.basename(filename);

  const filePath = path.join(process.cwd(), "uploads", "resumes", safeFilename);

  try {
    await fs.unlink(filePath);
  } catch (error) {
    const fileError = error as NodeJS.ErrnoException;

    if (fileError.code !== "ENOENT") {
      console.error("Resume file cleanup failed:", fileError);
    }
  }
};

// ==========================================
// HELPER: GET EMPLOYEE USER ID
// ==========================================

const getUserId = (req: AuthenticatedRequest): string => {
  if (!req.user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  if (req.user.role !== "EMPLOYEE") {
    throw new ApiError(403, "Only employees can manage resumes");
  }

  return req.user.id;
};

// ==========================================
// UPLOAD RESUME
// POST /api/v1/resumes
// ==========================================

export const uploadResumeController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = getUserId(req);

    if (!req.file) {
      throw new ApiError(400, "Please select a resume file");
    }

    // ----------------------------------------
    // Validate request body
    // ----------------------------------------

    const validation = createResumeSchema.safeParse(req.body);

    if (!validation.success) {
      await removeUploadedFile(req.file.filename);

      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: validation.error.flatten().fieldErrors,
      });

      return;
    }

    // ----------------------------------------
    // Create or update Resume
    // ----------------------------------------

    const resume = await resumeService.createResume(
      userId,
      validation.data.title,
      req.file,
      validation.data.cvId,
    );

    res.status(201).json({
      success: true,
      message: "Resume uploaded successfully",
      data: resume,
    });
  } catch (error) {
    // Remove uploaded file if operation fails
    await removeUploadedFile(req.file?.filename);

    next(error);
  }
};

// ==========================================
// GET MY RESUMES
// GET /api/v1/resumes
// ==========================================

export const getMyResumesController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = getUserId(req);

    const resumes = await resumeService.getMyResumes(userId);

    res.status(200).json({
      success: true,
      message: "Resumes fetched successfully",
      data: resumes,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// SET DEFAULT RESUME
// PATCH /api/v1/resumes/:id/default
// ==========================================

export const setDefaultResumeController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = getUserId(req);

    const validation = resumeIdSchema.safeParse(req.params);

    if (!validation.success) {
      throw new ApiError(400, "Invalid resume ID");
    }

    const resume = await resumeService.setDefaultResume(
      userId,
      validation.data.id,
    );

    res.status(200).json({
      success: true,
      message: "Default resume updated successfully",
      data: resume,
    });
  } catch (error) {
    next(error);
  }
};

// ==========================================
// DELETE RESUME
// DELETE /api/v1/resumes/:id
// ==========================================

export const deleteResumeController = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const userId = getUserId(req);

    const validation = resumeIdSchema.safeParse(req.params);

    if (!validation.success) {
      throw new ApiError(400, "Invalid resume ID");
    }

    const result = await resumeService.deleteResume(userId, validation.data.id);

    res.status(200).json({
      success: true,
      message: result.message,
      data: null,
    });
  } catch (error) {
    next(error);
  }
};
