import type { NextFunction, Request, Response } from "express";

import fs from "node:fs/promises";
import path from "node:path";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

import * as skillService from "./skill.service";

import {
  createSkillSchema,
  createSkillDraftSchema,
  updateSkillSchema,
  skillQuerySchema,
} from "./skill.validation";

// ==========================================
// AUTHENTICATION AND ROUTE HELPERS
// ==========================================

function getUserId(req: Request): string {
  if (!req.user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  if (req.user.role !== "EMPLOYEE") {
    throw new ApiError(403, "Only employees can manage skill services");
  }

  return req.user.id;
}

function getParam(req: Request, key: string): string {
  const value = req.params[key];
  const param = Array.isArray(value) ? value[0] : value;

  if (typeof param === "string" && param.trim()) {
    return param.trim();
  }

  throw new ApiError(400, `Invalid route parameter: ${key}`);
}

// ==========================================
// THUMBNAIL AUTHORIZATION
// Run before Multer writes a file.
// ==========================================

export async function authorizeThumbnailUpload(
  req: Request,
  _res: Response,
  next: NextFunction,
) {
  const userId = getUserId(req);

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { status: true },
  });

  if (!user || user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  next();
}

// ==========================================
// THUMBNAIL CLEANUP
// Only remove the uploaded filename from the expected directory.
// ==========================================

const THUMBNAIL_DIRECTORY = path.resolve(
  process.cwd(),
  "uploads",
  "skill-thumbnails",
);

function isLocalFilename(filename: string): boolean {
  return (
    Boolean(filename) &&
    filename !== "." &&
    filename !== ".." &&
    !filename.includes("/") &&
    !filename.includes("\\") &&
    path.basename(filename) === filename
  );
}

async function removeSkillThumbnail(filename?: string): Promise<void> {
  if (!filename || !isLocalFilename(filename)) return;

  try {
    await fs.unlink(path.join(THUMBNAIL_DIRECTORY, filename));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Skill thumbnail cleanup failed:", error);
    }
  }
}

// ==========================================
// CREATE AND SUBMIT SERVICE
// ==========================================

export async function create(req: Request, res: Response) {
  const userId = getUserId(req);
  const input = createSkillSchema.parse(req.body);
  const result = await skillService.createSkill(userId, input);

  return res.status(201).json({
    success: true,
    message: "Skill service created and submitted for review",
    data: result,
  });
}

// ==========================================
// CREATE INCOMPLETE DRAFT
// ==========================================

export async function createDraft(req: Request, res: Response) {
  const userId = getUserId(req);
  const input = createSkillDraftSchema.parse(req.body);
  const result = await skillService.createSkillDraft(userId, input);

  return res.status(201).json({
    success: true,
    message: "Skill service saved as draft",
    data: result,
  });
}

// ==========================================
// UPLOAD THUMBNAIL
// ==========================================

export async function uploadThumbnail(req: Request, res: Response) {
  try {
    getUserId(req);

    if (!req.file) {
      throw new ApiError(400, "Please select a thumbnail image");
    }

    const { filename } = req.file;

    // Keep the upload response compatible with the cover image validator.
    if (
      !isLocalFilename(filename) ||
      !/^[a-zA-Z0-9_-][a-zA-Z0-9._-]*$/.test(filename)
    ) {
      throw new ApiError(400, "Invalid thumbnail filename");
    }

    return res.status(201).json({
      success: true,
      message: "Skill thumbnail uploaded successfully",
      data: {
        coverImageUrl: `/uploads/skill-thumbnails/${filename}`,
      },
    });
  } catch (error) {
    await removeSkillThumbnail(req.file?.filename);
    throw error;
  }
}

// ==========================================
// PUBLIC: LIST APPROVED SERVICES
// ==========================================

export async function list(req: Request, res: Response) {
  const query = skillQuerySchema.parse(req.query);

  const result = await skillService.getSkills(
    query.page,
    query.limit,
    query.q,
    query.category,
    {
      district: query.district,
      workMode: query.workMode,
      pricingType: query.pricingType,
    },
  );

  return res.status(200).json({
    success: true,
    data: result,
  });
}

// ==========================================
// EMPLOYEE: MY SERVICES
// ==========================================

export async function mine(req: Request, res: Response) {
  const userId = getUserId(req);
  const result = await skillService.getMySkills(userId);

  return res.status(200).json({
    success: true,
    data: result,
  });
}

// ==========================================
// PUBLIC: SERVICE DETAILS
// Supports service ID or slug.
// ==========================================

export async function details(req: Request, res: Response) {
  const skillId = getParam(req, "id");
  const result = await skillService.getSkillById(skillId);

  return res.status(200).json({
    success: true,
    data: result,
  });
}

// ==========================================
// EMPLOYEE: UPDATE OWN SERVICE
// ==========================================

export async function update(req: Request, res: Response) {
  const userId = getUserId(req);
  const skillId = getParam(req, "id");
  const input = updateSkillSchema.parse(req.body);

  const result = await skillService.updateSkill(userId, skillId, input);

  return res.status(200).json({
    success: true,
    message: "Skill service updated successfully",
    data: result,
  });
}

// ==========================================
// EMPLOYEE: SUBMIT OR RESUBMIT
// ==========================================

export async function submit(req: Request, res: Response) {
  const userId = getUserId(req);
  const skillId = getParam(req, "id");

  const result = await skillService.submitSkill(userId, skillId);

  return res.status(200).json({
    success: true,
    message: "Skill service submitted for admin review",
    data: result,
  });
}

// ==========================================
// EMPLOYEE: PAUSE APPROVED SERVICE
// ==========================================

export async function pause(req: Request, res: Response) {
  const userId = getUserId(req);
  const skillId = getParam(req, "id");

  const result = await skillService.pauseSkill(userId, skillId);

  return res.status(200).json({
    success: true,
    message: "Skill service paused successfully",
    data: result,
  });
}

// ==========================================
// EMPLOYEE: RESUME PAUSED SERVICE
// ==========================================

export async function resume(req: Request, res: Response) {
  const userId = getUserId(req);
  const skillId = getParam(req, "id");

  const result = await skillService.resumeSkill(userId, skillId);

  return res.status(200).json({
    success: true,
    message: "Skill service resumed successfully",
    data: result,
  });
}

// ==========================================
// EMPLOYEE: DELETE OWN SERVICE
// ==========================================

export async function remove(req: Request, res: Response) {
  const userId = getUserId(req);
  const skillId = getParam(req, "id");
  const result = await skillService.deleteSkill(userId, skillId);
  return res.status(200).json({
    success: true,
    ...result,
  });
}
