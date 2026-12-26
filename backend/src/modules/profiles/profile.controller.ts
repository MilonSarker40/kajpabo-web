import type { Request, Response } from "express";
import fs from "node:fs/promises";
import path from "node:path";
import {
  updateProfileSchema,
  profileProgressSchema,
  publicProfileParamsSchema,
} from "./profile.validation";
import * as profileService from "./profile.service";
import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

// ==========================================
// AUTHENTICATED EMPLOYEE
// The service also verifies the current database role and account status.
// ==========================================

function getEmployeeId(req: Request): string {
  if (!req.user?.id || !req.user.id.trim()) {
    throw new ApiError(401, "Authentication required");
  }

  if (req.user.role !== "EMPLOYEE") {
    throw new ApiError(403, "Only employees can manage employee profiles");
  }

  return req.user.id;
}

// ==========================================
// ROUTE PARAMETER
// Compatible with string and string-array Express parameter types.
// ==========================================

function getParam(req: Request, key: string): string {
  const rawValue = req.params[key];

  const value =
    typeof rawValue === "string"
      ? rawValue
      : Array.isArray(rawValue) && rawValue.length === 1
        ? rawValue[0]
        : undefined;

  if (typeof value !== "string" || !value.trim()) {
    throw new ApiError(400, `Invalid route parameter: ${key}`);
  }

  return value.trim();
}

// ==========================================
// UPLOADED AVATAR CLEANUP
// Remove only the newly uploaded local file.
// ==========================================

const AVATAR_PREFIX = "/uploads/profile-avatars/";

const AVATAR_DIRECTORY = path.resolve(
  process.cwd(),
  "uploads",
  "profile-avatars",
);

async function cleanupUploadedAvatar(filename?: string): Promise<void> {
  if (
    !filename ||
    filename === "." ||
    filename === ".." ||
    filename !== path.basename(filename) ||
    !/^[a-zA-Z0-9._-]+$/.test(filename) ||
    filename.includes("/") ||
    filename.includes("\\") ||
    filename.includes("\0")
  ) {
    return;
  }

  const filePath = path.join(AVATAR_DIRECTORY, filename);

  try {
    // Never unlink a file still referenced by a user.
    // If the database is unavailable, leave the file for later cleanup.
    const referenceCount = await prisma.user.count({
      where: {
        avatarUrl: AVATAR_PREFIX + filename,
      },
    });

    if (referenceCount > 0) {
      return;
    }

    await fs.unlink(filePath);
  } catch (error) {
    const cleanupError = error as NodeJS.ErrnoException;

    if (cleanupError.code !== "ENOENT") {
      console.error("Failed to cleanup uploaded profile avatar:", error);
    }
  }
}

// ==========================================
// GET MY PROFILE
// GET /profiles/me
// ==========================================

export async function getMe(req: Request, res: Response) {
  const userId = getEmployeeId(req);
  const user = await profileService.getMyProfile(userId);

  return res.status(200).json({
    success: true,
    message: "Profile fetched successfully",
    data: user,
  });
}

// ==========================================
// CREATE / UPDATE PROFILE
// PATCH /profiles/me
// ==========================================

export async function updateMe(req: Request, res: Response) {
  const userId = getEmployeeId(req);
  const input = updateProfileSchema.parse(req.body);
  const profile = await profileService.updateMyProfile(userId, input);

  return res.status(200).json({
    success: true,
    message: "Profile updated successfully",
    data: profile,
  });
}

// ==========================================
// PROFILE PROGRESS
// PATCH /profiles/me/progress
// ==========================================

export async function updateProgress(req: Request, res: Response) {
  const userId = getEmployeeId(req);
  const input = profileProgressSchema.parse(req.body);
  const profile = await profileService.updateProfileProgress(userId, input);

  return res.status(200).json({
    success: true,
    message: "Profile progress saved successfully",
    data: profile,
  });
}

// ==========================================
// UPLOAD / UPDATE AVATAR
// PATCH /profiles/me/avatar
// ==========================================

export async function uploadAvatar(req: Request, res: Response) {
  // Multer may already have written the file when this handler runs.
  // The authorization check is therefore inside the cleanup boundary.
  const filename = req.file?.filename;

  const user = await (async () => {
    try {
      const userId = getEmployeeId(req);
      if (!filename) {
        throw new ApiError(400, "Please select a profile image");
      }
      return await profileService.updateProfileAvatar(userId, filename);
    } catch (error) {
      await cleanupUploadedAvatar(filename);
      throw error;
    }
  })();

  // Keep response serialization outside the cleanup boundary.
  // The service has committed the new avatar at this point.
  return res.status(200).json({
    success: true,
    message: "Profile picture updated successfully",
    data: user,
  });
}

// ==========================================
// REMOVE AVATAR
// DELETE /profiles/me/avatar
// ==========================================

export async function removeAvatar(req: Request, res: Response) {
  const userId = getEmployeeId(req);
  const user = await profileService.removeProfileAvatar(userId);

  return res.status(200).json({
    success: true,
    message: "Profile picture removed successfully",
    data: user,
  });
}

// ==========================================
// PUBLIC EMPLOYEE PROFILE
// GET /profiles/:userId
// ==========================================

export async function getPublic(req: Request, res: Response) {
  const params = publicProfileParamsSchema.parse({
    userId: getParam(req, "userId"),
  });

  const user = await profileService.getPublicProfile(params.userId);

  return res.status(200).json({
    success: true,
    message: "Public profile fetched successfully",
    data: user,
  });
}
