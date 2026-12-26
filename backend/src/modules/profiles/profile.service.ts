import { Prisma } from "@prisma/client";
import fs from "node:fs/promises";
import path from "node:path";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

import type { UpdateProfileInput, ProfileProgressInput } from "./profile.types";

// ==========================================
// SHARED CONFIGURATION
// ==========================================

const AVATAR_PREFIX = "/uploads/profile-avatars/";
const AVATAR_FILENAME_PATTERN = /^[a-f0-9-]+\.(jpg|jpeg|png|webp)$/i;
const AVATAR_DIRECTORY = path.resolve(
  process.cwd(),
  "uploads",
  "profile-avatars",
);

const MAX_TRANSACTION_ATTEMPTS = 3;

type UserReader = Pick<Prisma.TransactionClient, "user">;

const avatarResponseSelect = {
  id: true,
  name: true,
  email: true,
  avatarUrl: true,
} satisfies Prisma.UserSelect;

// ==========================================
// ACTIVE EMPLOYEE AUTHORIZATION
// ==========================================

async function requireActiveEmployee(client: UserReader, userId: string) {
  const user = await client.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      status: true,
      avatarUrl: true,
    },
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.role !== "EMPLOYEE") {
    throw new ApiError(403, "Only employees can manage employee profiles");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  return user;
}

// ==========================================
// TRANSACTION RETRY
// ==========================================

async function runTransaction<T>(
  operation: (tx: Prisma.TransactionClient) => Promise<T>,
): Promise<T> {
  for (let attempt = 1; attempt <= MAX_TRANSACTION_ATTEMPTS; attempt++) {
    try {
      return await prisma.$transaction(operation, {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      });
    } catch (error) {
      const retryable =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034";

      if (!retryable) {
        throw error;
      }

      if (attempt === MAX_TRANSACTION_ATTEMPTS) {
        throw new ApiError(
          409,
          "Your profile changed during this operation. Please refresh and try again.",
        );
      }
    }
  }

  throw new ApiError(409, "Unable to update your profile. Please try again.");
}

// ==========================================
// PROFILE COMPLETION
// Count real education or experience records, not empty JSON objects.
// Keep this calculation consistent with the Profile Overview and Wizard.
// ==========================================

function text(value: unknown): string {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number") return String(value);
  return "";
}

function getRecords(value: unknown): Record<string, unknown>[] {
  let parsed = value;

  // Older records may have been stored as JSON strings or single objects.
  if (typeof parsed === "string") {
    try {
      parsed = JSON.parse(parsed);
    } catch {
      return [];
    }
  }

  return (Array.isArray(parsed) ? parsed : [parsed]).filter(
    (item): item is Record<string, unknown> =>
      item !== null && typeof item === "object" && !Array.isArray(item),
  );
}

function calculateProfileCompletion(profile: {
  headline: string | null;
  summary: string | null;
  district: string | null;
  skills: string[];
  education: Prisma.JsonValue | null;
  experience: Prisma.JsonValue | null;
}): boolean {
  const hasEducation = getRecords(profile.education).some(
    (item) =>
      Boolean(text(item.degree || item.title || item.qualification)) &&
      Boolean(text(item.institution || item.school || item.university)),
  );

  const hasExperience = getRecords(profile.experience).some(
    (item) =>
      Boolean(text(item.position || item.jobTitle || item.title)) &&
      Boolean(text(item.company || item.companyName)),
  );

  return Boolean(
    profile.headline?.trim() &&
    profile.summary?.trim() &&
    profile.district?.trim() &&
    profile.skills.some((skill) => Boolean(skill.trim())) &&
    (hasEducation || hasExperience),
  );
}

async function synchronizeProfileCompletion(
  tx: Prisma.TransactionClient,
  profile: Parameters<typeof calculateProfileCompletion>[0] & {
    userId: string;
  },
) {
  const profileCompleted = calculateProfileCompletion(profile);

  return tx.profile.update({
    where: { userId: profile.userId },
    data: { profileCompleted },
  });
}

// ==========================================
// GET LOGGED-IN EMPLOYEE PROFILE
// Private personal fields are returned only for the profile owner.
// ==========================================

export async function getMyProfile(userId: string) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      role: true,
      avatarUrl: true,
      status: true,
      profile: true,
      resumes: {
        orderBy: [{ isDefault: "desc" }, { createdAt: "desc" }],
      },
    },
  });

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  if (user.role !== "EMPLOYEE") {
    throw new ApiError(403, "Employee profile not available");
  }

  if (user.status !== "ACTIVE") {
    throw new ApiError(403, "Your account is not active");
  }

  return user;
}

// ==========================================
// UPDATE LOGGED-IN EMPLOYEE PROFILE
// PATCH supports partial updates and explicit null values.
// ==========================================

export async function updateMyProfile(
  userId: string,
  input: UpdateProfileInput,
) {
  const data: Omit<Prisma.ProfileUncheckedCreateInput, "userId"> = {};

  if (input.headline !== undefined) {
    data.headline = input.headline;
  }

  if (input.summary !== undefined) {
    data.summary = input.summary;
  }

  if (input.dateOfBirth !== undefined) {
    data.dateOfBirth = input.dateOfBirth;
  }

  if (input.district !== undefined) {
    data.district = input.district;
  }

  if (input.address !== undefined) {
    data.address = input.address;
  }

  if (input.skills !== undefined) {
    data.skills = input.skills;
  }

  if (input.portfolioUrl !== undefined) {
    data.portfolioUrl = input.portfolioUrl;
  }

  if (input.availability !== undefined) {
    data.availability = input.availability;
  }

  if (input.completedSteps !== undefined) {
    data.completedSteps = input.completedSteps;
  }

  // undefined: keep the current value.
  // null: clear the database column.
  // []: save an empty JSON array.
  if (input.education !== undefined) {
    data.education =
      input.education === null
        ? Prisma.DbNull
        : (input.education as Prisma.InputJsonValue);
  }

  if (input.experience !== undefined) {
    data.experience =
      input.experience === null
        ? Prisma.DbNull
        : (input.experience as Prisma.InputJsonValue);
  }

  if (input.draftData !== undefined) {
    data.draftData =
      input.draftData === null
        ? Prisma.DbNull
        : (input.draftData as Prisma.InputJsonValue);
  }

  return runTransaction(async (tx) => {
    await requireActiveEmployee(tx, userId);

    const profile = await tx.profile.upsert({
      where: { userId },
      create: { ...data, userId },
      update: data,
    });

    // Profile fields and completion flag are written in the same transaction.
    return synchronizeProfileCompletion(tx, profile);
  });
}

// ==========================================
// UPDATE PROFILE PROGRESS
// The supplied step count never determines profileCompleted.
// ==========================================

export async function updateProfileProgress(
  userId: string,
  input: ProfileProgressInput,
) {
  return runTransaction(async (tx) => {
    await requireActiveEmployee(tx, userId);

    const profile = await tx.profile.upsert({
      where: { userId },
      create: {
        userId,
        completedSteps: input.completedSteps,
        profileCompleted: false,
      },
      update: {
        completedSteps: input.completedSteps,
      },
    });

    return synchronizeProfileCompletion(tx, profile);
  });
}

// ==========================================
// AVATAR FILE HELPERS
// Only delete files in the known avatar upload directory.
// ==========================================

function validAvatarFilename(filename: string): boolean {
  return (
    filename === path.basename(filename) &&
    AVATAR_FILENAME_PATTERN.test(filename)
  );
}

function getLocalAvatarFilename(url?: string | null): string | null {
  if (!url?.startsWith(AVATAR_PREFIX)) {
    return null;
  }
  const filename = url.slice(AVATAR_PREFIX.length);
  return validAvatarFilename(filename) ? filename : null;
}

async function cleanupOldAvatar(
  oldAvatarUrl?: string | null,
  currentAvatarUrl?: string | null,
): Promise<void> {
  if (!oldAvatarUrl || oldAvatarUrl === currentAvatarUrl) {
    return;
  }
  const filename = getLocalAvatarFilename(oldAvatarUrl);
  if (!filename) {
    return;
  }
  try {
    // Avoid deleting a legacy file still referenced by another account.
    // Upload middleware should assign a unique filename to every new file.
    const referenceCount = await prisma.user.count({
      where: { avatarUrl: oldAvatarUrl },
    });
    if (referenceCount > 0) {
      return;
    }
    await fs.unlink(path.join(AVATAR_DIRECTORY, filename));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") {
      console.error("Old profile avatar cleanup failed:", error);
    }

    // Do not report failure after the database change has committed.
  }
}

// ==========================================
// UPLOAD / UPDATE PROFILE AVATAR
// Commit the database change before removing the previous file.
// ==========================================

export async function updateProfileAvatar(userId: string, filename: string) {
  if (!validAvatarFilename(filename)) {
    throw new ApiError(400, "Invalid avatar filename");
  }
  const avatarUrl = AVATAR_PREFIX + filename;
  const result = await runTransaction(async (tx) => {
    const existingUser = await requireActiveEmployee(tx, userId);
    const user = await tx.user.update({
      where: { id: userId },
      data: { avatarUrl },
      select: avatarResponseSelect,
    });

    return {
      user,
      previousAvatarUrl: existingUser.avatarUrl,
    };
  });
  await cleanupOldAvatar(result.previousAvatarUrl, result.user.avatarUrl);
  return result.user;
}

// ==========================================
// REMOVE PROFILE AVATAR
// The operation is idempotent: null remains null.
// ==========================================

export async function removeProfileAvatar(userId: string) {
  const result = await runTransaction(async (tx) => {
    const existingUser = await requireActiveEmployee(tx, userId);

    const user = await tx.user.update({
      where: { id: userId },
      data: { avatarUrl: null },
      select: avatarResponseSelect,
    });

    return {
      user,
      previousAvatarUrl: existingUser.avatarUrl,
    };
  });

  await cleanupOldAvatar(result.previousAvatarUrl, null);

  return result.user;
}

// ==========================================
// GET PUBLIC EMPLOYEE PROFILE
// Deliberately exclude phone, email, date of birth, exact address,
// draft data, completion steps, private resumes and account status.
// ==========================================

export async function getPublicProfile(userId: string) {
  const user = await prisma.user.findFirst({
    where: {
      id: userId,
      role: "EMPLOYEE",
      status: "ACTIVE",
    },
    select: {
      id: true,
      name: true,
      avatarUrl: true,
      createdAt: true,

      profile: {
        select: {
          headline: true,
          summary: true,
          district: true,
          skills: true,
          education: true,
          experience: true,
          portfolioUrl: true,
          availability: true,
          profileCompleted: true,
        },
      },
    },
  });

  if (!user || !user.profile) {
    throw new ApiError(404, "Employee profile not found");
  }

  const profile = user.profile;

  // Existing JSON columns may contain additional legacy keys.
  // Project only public career fields instead of exposing raw JSON.
  const education = getRecords(profile.education)
    .map((item) => {
      const institution = text(
        item.institution || item.school || item.university,
      );
      const degree = text(item.degree || item.title || item.qualification);
      const fieldOfStudy = text(item.fieldOfStudy || item.department);

      return {
        institution,
        degree,
        fieldOfStudy,
        department: fieldOfStudy,
        startYear: text(item.startYear),
        endYear: text(item.endYear),
        description: text(item.description),
      };
    })
    .filter((item) => item.institution && item.degree);

  const experience = getRecords(profile.experience)
    .map((item) => {
      const company = text(item.company || item.companyName);
      const position = text(item.position || item.jobTitle || item.title);
      const currentlyWorking = item.currentlyWorking === true;

      return {
        company,
        position,
        jobTitle: position,
        employmentType: text(item.employmentType),
        location: text(item.location),
        startDate: text(item.startDate),
        endDate: currentlyWorking ? "" : text(item.endDate),
        currentlyWorking,
        description: text(item.description),
      };
    })
    .filter((item) => item.company && item.position);

  return {
    ...user,
    profile: {
      ...profile,
      education,
      experience,
    },
  };
}
