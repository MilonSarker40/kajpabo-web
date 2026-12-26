import type { Response, NextFunction } from "express";

import type { AuthenticatedRequest } from "../../middleware/auth.middleware";

import { createCompanySchema, updateCompanySchema } from "./company.validation";

import * as companyService from "./company.service";

// ==========================================
// AUTHENTICATED USER
// ==========================================

function getAuthenticatedUserId(
  req: AuthenticatedRequest,
  res: Response,
): string | null {
  const userId = req.user?.id;

  if (!userId) {
    res.status(401).json({
      success: false,
      message: "Unauthorized. Please login first.",
    });

    return null;
  }

  return userId;
}

// ==========================================
// VALIDATE COMPANY ID
// ==========================================

function getCompanyId(req: AuthenticatedRequest, res: Response): string | null {
  const companyId = req.params.id;

  if (typeof companyId !== "string" || !companyId.trim()) {
    res.status(400).json({
      success: false,
      message: "Invalid company ID",
    });

    return null;
  }

  return companyId;
}

// ==========================================
// GET ALL MY COMPANIES
// ==========================================

export async function getMyCompaniesController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (!userId) return;

    const companies = await companyService.getMyCompanies(userId);

    res.status(200).json({
      success: true,
      message: "Company profiles fetched successfully",
      data: companies,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// GET SINGLE COMPANY
// ==========================================

export async function getCompanyByIdController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (!userId) return;

    const companyId = getCompanyId(req, res);
    if (!companyId) return;

    const company = await companyService.getCompanyById(userId, companyId);

    res.status(200).json({
      success: true,
      message: "Company profile fetched successfully",
      data: company,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// CREATE COMPANY
// ==========================================

export async function createCompanyController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (!userId) return;

    const parsed = createCompanySchema.safeParse(req.body);

    if (!parsed.success) {
      if (req.file) {
        await companyService
          .removeUploadedLogo(req.file.filename)
          .catch(() => undefined);
      }

      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });

      return;
    }

    const company = await companyService.createCompany(
      userId,
      parsed.data,
      req.file?.filename,
    );

    res.status(201).json({
      success: true,
      message: "Company profile created successfully",
      data: company,
    });
  } catch (error) {
    if (req.file) {
      await companyService
        .removeUploadedLogo(req.file.filename)
        .catch(() => undefined);
    }

    next(error);
  }
}

// ==========================================
// UPDATE COMPANY
// ==========================================

export async function updateCompanyController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (!userId) return;

    const companyId = getCompanyId(req, res);
    if (!companyId) return;

    const parsed = updateCompanySchema.safeParse(req.body);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: parsed.error.flatten(),
      });

      return;
    }

    const company = await companyService.updateCompany(
      userId,
      companyId,
      parsed.data,
    );

    res.status(200).json({
      success: true,
      message: "Company profile updated successfully",
      data: company,
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// DELETE COMPANY
// ==========================================

export async function deleteCompanyController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (!userId) return;

    const companyId = getCompanyId(req, res);
    if (!companyId) return;

    await companyService.deleteCompany(userId, companyId);

    res.status(200).json({
      success: true,
      message: "Company profile deleted successfully",
    });
  } catch (error) {
    next(error);
  }
}

// ==========================================
// UPLOAD COMPANY LOGO
// ==========================================

export async function uploadCompanyLogoController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (!userId) return;

    const companyId = getCompanyId(req, res);
    if (!companyId) return;

    if (!req.file) {
      res.status(400).json({
        success: false,
        message: "Please select a company logo",
      });

      return;
    }

    const company = await companyService.uploadCompanyLogo(
      userId,
      companyId,
      req.file.filename,
    );

    res.status(200).json({
      success: true,
      message: "Company logo uploaded successfully",
      data: company,
    });
  } catch (error) {
    if (req.file) {
      await companyService
        .removeUploadedLogo(req.file.filename)
        .catch(() => undefined);
    }

    next(error);
  }
}

// ==========================================
// DELETE COMPANY LOGO
// ==========================================

export async function deleteCompanyLogoController(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const userId = getAuthenticatedUserId(req, res);
    if (!userId) return;

    const companyId = getCompanyId(req, res);
    if (!companyId) return;

    const company = await companyService.deleteCompanyLogo(userId, companyId);

    res.status(200).json({
      success: true,
      message: "Company logo deleted successfully",
      data: company,
    });
  } catch (error) {
    next(error);
  }
}
