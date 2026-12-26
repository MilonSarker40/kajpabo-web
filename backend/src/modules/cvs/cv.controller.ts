import type { Request, Response } from "express";

import { createCVSchema, updateCVSchema } from "./cv.validation";

import * as cvService from "./cv.service";

import { ApiError } from "../../utils/api-error";

// ==========================================
// AUTHENTICATED USER
// ==========================================

function getUserId(req: Request): string {
  if (!req.user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  return req.user.id;
}

// ==========================================
// ROUTE PARAMETER
// ==========================================

function getCVId(req: Request): string {
  const value = req.params.id;

  const id = Array.isArray(value) ? value[0] : value;

  if (
    !id ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      id,
    )
  ) {
    throw new ApiError(400, "Invalid CV ID");
  }

  return id;
}

// ==========================================
// CREATE CV
// ==========================================

export async function createCV(req: Request, res: Response) {
  const userId = getUserId(req);

  const input = createCVSchema.parse(req.body);

  const cv = await cvService.createCV(userId, input);

  return res.status(201).json({
    success: true,
    message: "CV created successfully",
    data: cv,
  });
}

// ==========================================
// GET MY CVS
// ==========================================

export async function getMyCVs(req: Request, res: Response) {
  const userId = getUserId(req);

  const cvs = await cvService.getMyCVs(userId);

  return res.status(200).json({
    success: true,
    message: "CVs fetched successfully",
    data: cvs,
  });
}

// ==========================================
// GET SINGLE CV
// ==========================================

export async function getCVById(req: Request, res: Response) {
  const userId = getUserId(req);
  const cvId = getCVId(req);

  const cv = await cvService.getMyCVById(userId, cvId);

  return res.status(200).json({
    success: true,
    message: "CV fetched successfully",
    data: cv,
  });
}

// ==========================================
// UPDATE CV
// ==========================================

export async function updateCV(req: Request, res: Response) {
  const userId = getUserId(req);
  const cvId = getCVId(req);

  const input = updateCVSchema.parse(req.body);

  const cv = await cvService.updateCV(userId, cvId, input);

  return res.status(200).json({
    success: true,
    message: "CV updated successfully",
    data: cv,
  });
}

// ==========================================
// DELETE CV
// ==========================================

export async function deleteCV(req: Request, res: Response) {
  const userId = getUserId(req);
  const cvId = getCVId(req);

  const result = await cvService.deleteCV(userId, cvId);

  return res.status(200).json({
    success: true,
    message: result.message,
    data: {
      id: result.id,
    },
  });
}
