import type { Request, Response } from "express";

import * as service from "./hire-request.service";

import {
  createHireRequestSchema,
  respondHireRequestSchema,
  hireRequestParamsSchema,
} from "./hire-request.validation";

import { ApiError } from "../../utils/api-error";

// ==========================================
// TYPES
// ==========================================

type HireRequestRole = "CLIENT" | "EMPLOYEE";

// ==========================================
// AUTHENTICATION & ROLE VALIDATION
// ==========================================

function getAuthenticatedUser(req: Request, requiredRole?: HireRequestRole) {
  const user = req.user;

  if (!user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  if (user.role !== "CLIENT" && user.role !== "EMPLOYEE") {
    throw new ApiError(403, "You are not authorized to manage hire requests");
  }

  if (requiredRole && user.role !== requiredRole) {
    throw new ApiError(
      403,
      requiredRole === "CLIENT"
        ? "Only clients can perform this action"
        : "Only employees can perform this action",
    );
  }

  return {
    id: user.id,
    role: user.role,
  };
}

// ==========================================
// ROUTE PARAMETER VALIDATION
// ==========================================

function getRequestId(req: Request): string {
  const params = hireRequestParamsSchema.parse({
    id: req.params.id,
  });

  return params.id;
}

// ==========================================
// CLIENT: CREATE HIRE REQUEST
// POST /api/v1/hire-requests
// ==========================================

export async function create(req: Request, res: Response) {
  const user = getAuthenticatedUser(req, "CLIENT");

  const input = createHireRequestSchema.parse(req.body);

  const result = await service.createHireRequest(user.id, input);

  return res.status(201).json({
    success: true,
    message: "Hire request sent successfully",
    data: result,
  });
}

// ==========================================
// CLIENT / EMPLOYEE: GET MY HIRE REQUESTS
// GET /api/v1/hire-requests/mine
// ==========================================

export async function mine(req: Request, res: Response) {
  const user = getAuthenticatedUser(req);

  const result = await service.getMyHireRequests(user.id);

  return res.status(200).json({
    success: true,
    message: "Hire requests fetched successfully",
    data: result,
  });
}

// ==========================================
// EMPLOYEE: ACCEPT / REJECT HIRE REQUEST
// PATCH /api/v1/hire-requests/:id/respond
// ==========================================

export async function respond(req: Request, res: Response) {
  const user = getAuthenticatedUser(req, "EMPLOYEE");

  const requestId = getRequestId(req);

  const input = respondHireRequestSchema.parse(req.body);

  const result = await service.respondToHireRequest(
    user.id,
    requestId,
    input.decision,
  );

  const message =
    input.decision === "ACCEPTED"
      ? "Hire request accepted successfully"
      : "Hire request rejected successfully";

  return res.status(200).json({
    success: true,
    message,
    data: result,
  });
}

// ==========================================
// CLIENT: CANCEL HIRE REQUEST
// PATCH /api/v1/hire-requests/:id/cancel
// ==========================================

export async function cancel(req: Request, res: Response) {
  const user = getAuthenticatedUser(req, "CLIENT");
  const requestId = getRequestId(req);
  const result = await service.cancelHireRequest(user.id, requestId);

  return res.status(200).json({
    success: true,
    message: result.message,
    data: result.data,
  });
}
