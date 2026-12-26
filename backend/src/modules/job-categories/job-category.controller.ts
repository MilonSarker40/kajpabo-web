import type { Request, Response } from "express";

import { ApiError } from "../../utils/api-error";

import {
  createJobCategorySchema,
  updateJobCategorySchema,
} from "./job-category.validation";

import * as categoryService from "./job-category.service";

type AuthenticatedRequest = Request & {
  user?: {
    id: string;
    role: string;
  };
};

// ==========================================
// ADMIN CHECK
// ==========================================

function getAdmin(req: AuthenticatedRequest) {
  if (!req.user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  if (req.user.role !== "ADMIN") {
    throw new ApiError(403, "Only admins can manage categories");
  }

  return req.user;
}

// ==========================================
// GET ROUTE PARAMETER
// ==========================================

function getParam(req: Request, key: string): string {
  const value = req.params[key];

  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  throw new ApiError(400, `Invalid route parameter: ${key}`);
}

// ==========================================
// GET ACTIVE CATEGORIES
// PUBLIC
// ==========================================

export async function getActiveCategories(_req: Request, res: Response) {
  const categories = await categoryService.getActiveCategories();

  return res.status(200).json({
    success: true,
    message: "Categories fetched successfully",
    data: categories,
  });
}

// ==========================================
// GET ALL CATEGORIES
// ADMIN
// ==========================================

export async function getAllCategories(req: Request, res: Response) {
  getAdmin(req as AuthenticatedRequest);

  const categories = await categoryService.getAllCategories();

  return res.status(200).json({
    success: true,
    message: "Categories fetched successfully",
    data: categories,
  });
}

// ==========================================
// CREATE CATEGORY
// ADMIN
// ==========================================

export async function createCategory(req: Request, res: Response) {
  getAdmin(req as AuthenticatedRequest);

  const input = createJobCategorySchema.parse(req.body);

  const category = await categoryService.createCategory(input);

  return res.status(201).json({
    success: true,
    message: "Category created successfully",
    data: category,
  });
}

// ==========================================
// UPDATE CATEGORY
// ADMIN
// ==========================================

export async function updateCategory(req: Request, res: Response) {
  getAdmin(req as AuthenticatedRequest);

  const input = updateJobCategorySchema.parse(req.body);

  const category = await categoryService.updateCategory(
    getParam(req, "id"),
    input,
  );

  return res.status(200).json({
    success: true,
    message: "Category updated successfully",
    data: category,
  });
}

// ==========================================
// DELETE CATEGORY
// SOFT DELETE
// ==========================================

export async function deleteCategory(req: Request, res: Response) {
  getAdmin(req as AuthenticatedRequest);

  const category = await categoryService.deleteCategory(getParam(req, "id"));

  return res.status(200).json({
    success: true,
    message: "Category deactivated successfully",
    data: category,
  });
}
