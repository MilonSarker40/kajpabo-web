import { Router } from "express";
import type { Request, Response, NextFunction } from "express";

import {
  authenticate,
  requireRole,
  type AuthenticatedRequest,
} from "../../middleware/auth.middleware";

import { uploadCompanyLogo } from "../../middleware/upload.middleware";

import {
  getMyCompaniesController,
  getCompanyByIdController,
  createCompanyController,
  updateCompanyController,
  deleteCompanyController,
  uploadCompanyLogoController,
  deleteCompanyLogoController,
} from "./company.controller";

import { createCompanySchema, updateCompanySchema } from "./company.validation";

import { z } from "zod";

const router = Router();

// ==========================================
// CLIENT ROLE MIDDLEWARE
// ==========================================

function requireClient(req: Request, _res: Response, next: NextFunction): void {
  try {
    requireRole(req as AuthenticatedRequest, "CLIENT");
    next();
  } catch (error) {
    next(error);
  }
}

router.use(authenticate, requireClient);

// ==========================================
// ROUTES
// ==========================================

// GET all companies
router.get("/", getMyCompaniesController);

// CREATE company
router.post("/", uploadCompanyLogo, createCompanyController);

// GET one company
router.get("/:id", getCompanyByIdController);

// UPDATE company
router.patch("/:id", updateCompanyController);

// DELETE company
router.delete("/:id", deleteCompanyController);

// UPLOAD company logo
router.post("/:id/logo", uploadCompanyLogo, uploadCompanyLogoController);

// DELETE company logo
router.delete("/:id/logo", deleteCompanyLogoController);

export default router;
