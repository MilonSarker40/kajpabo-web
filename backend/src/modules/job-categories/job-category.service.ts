import { randomUUID } from "node:crypto";
import { Prisma } from "@prisma/client";

import { prisma } from "../../config/prisma";
import { ApiError } from "../../utils/api-error";

import type {
  CreateJobCategoryInput,
  UpdateJobCategoryInput,
} from "./job-category.validation";

// ==========================================
// GENERATE UNIQUE SLUG
// ==========================================

function makeSlug(name: string): string {
  const base = name
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");

  return `${base || "category"}-${randomUUID().slice(0, 8)}`;
}

// ==========================================
// DATABASE ERROR HANDLER
// ==========================================

function handleDatabaseError(error: unknown): never {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    // Unique constraint violation.

    if (error.code === "P2002") {
      throw new ApiError(409, "Category already exists");
    }

    // Concurrent transaction conflict.

    if (error.code === "P2034") {
      throw new ApiError(
        409,
        "Another category update is in progress. Please try again.",
      );
    }

    // Record not found.

    if (error.code === "P2025") {
      throw new ApiError(404, "Category not found");
    }
  }

  throw error;
}

// ==========================================
// GET ALL CATEGORIES
// ADMIN
// ==========================================

export async function getAllCategories() {
  return prisma.jobCategory.findMany({
    orderBy: [
      {
        name: "asc",
      },
      {
        id: "asc",
      },
    ],
  });
}

// ==========================================
// GET ACTIVE CATEGORIES
// PUBLIC / CLIENT / EMPLOYEE
// ==========================================

export async function getActiveCategories() {
  return prisma.jobCategory.findMany({
    where: {
      isActive: true,
    },

    orderBy: [
      {
        name: "asc",
      },
      {
        id: "asc",
      },
    ],

    include: {
      _count: {
        select: {
          jobs: {
            where: {
              status: "PUBLISHED",
            },
          },
        },
      },
    },
  });
}

// ==========================================
// CREATE CATEGORY
// ADMIN ONLY
// ==========================================

export async function createCategory(input: CreateJobCategoryInput) {
  const name = input.name.trim();

  try {
    return await prisma.$transaction(
      async (tx) => {
        // Check duplicate category name.

        const existing = await tx.jobCategory.findFirst({
          where: {
            name: {
              equals: name,
              mode: "insensitive",
            },
          },

          select: {
            id: true,
            isActive: true,
          },
        });

        if (existing) {
          throw new ApiError(
            409,
            existing.isActive
              ? "Category already exists"
              : "This category already exists but is inactive. Activate the existing category instead.",
          );
        }

        // Create a new active category.

        return tx.jobCategory.create({
          data: {
            name,
            slug: makeSlug(name),
            isActive: true,
          },
        });
      },

      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  } catch (error) {
    handleDatabaseError(error);
  }
}

// ==========================================
// UPDATE CATEGORY
// ADMIN ONLY
// ==========================================

export async function updateCategory(
  id: string,
  input: UpdateJobCategoryInput,
) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        // ==================================
        // CHECK EXISTING CATEGORY
        // ==================================

        const category = await tx.jobCategory.findUnique({
          where: {
            id,
          },
        });

        if (!category) {
          throw new ApiError(404, "Category not found");
        }

        // ==================================
        // PREPARE UPDATE DATA
        // ==================================

        const updateData: Prisma.JobCategoryUpdateInput = {};

        // ==================================
        // UPDATE CATEGORY NAME
        // ==================================

        if (input.name !== undefined) {
          const name = input.name.trim();

          const existing = await tx.jobCategory.findFirst({
            where: {
              id: {
                not: id,
              },

              name: {
                equals: name,
                mode: "insensitive",
              },
            },

            select: {
              id: true,
            },
          });

          if (existing) {
            throw new ApiError(409, "Category name already exists");
          }

          updateData.name = name;

          // Keep the existing slug unchanged.
          // This preserves existing category URLs
          // and references.

          // ==================================
          // SYNCHRONIZE EMPLOYEE SKILL SERVICES
          // ==================================

          if (category.name !== name) {
            await tx.skillService.updateMany({
              where: {
                category: {
                  equals: category.name,
                  mode: "insensitive",
                },
              },

              data: {
                category: name,
              },
            });
          }
        }

        // ==================================
        // UPDATE ACTIVE STATUS
        // ==================================

        if (input.isActive !== undefined) {
          updateData.isActive = input.isActive;
        }

        // ==================================
        // SAVE CATEGORY
        // ==================================

        return tx.jobCategory.update({
          where: {
            id,
          },

          data: updateData,
        });
      },

      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  } catch (error) {
    handleDatabaseError(error);
  }
}

// ==========================================
// DELETE CATEGORY
// ADMIN ONLY / SOFT DELETE
// ==========================================

export async function deleteCategory(id: string) {
  try {
    // Soft delete preserves all existing jobs
    // and employee skill services.

    return await prisma.jobCategory.update({
      where: {
        id,
      },

      data: {
        isActive: false,
      },
    });
  } catch (error) {
    handleDatabaseError(error);
  }
}
