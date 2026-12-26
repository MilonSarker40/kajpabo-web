import type { Request, Response } from "express";

import { ApiError } from "../../utils/api-error";

import {
  createEmployeeReviewSchema,
  updateEmployeeReviewSchema,
  employeeReviewIdParamsSchema,
  applicationReviewParamsSchema,
  employeeReviewParamsSchema,
  employeeReviewQuerySchema,
} from "./employee-review.validation";

import * as employeeReviewService from "./employee-review.service";

// ==========================================
// AUTHENTICATED REQUEST TYPE
// ==========================================

type AuthenticatedRequest = Request & {
  user?: {
    id: string;
    role: string;
  };
};

// ==========================================
// GET AUTHENTICATED USER
// ==========================================

function requireUser(req: Request) {
  const authReq = req as AuthenticatedRequest;

  const user = authReq.user;

  if (!user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  return user;
}

// ==========================================
// REQUIRE CLIENT ROLE
// ==========================================

function requireClient(req: Request) {
  const user = requireUser(req);

  if (user.role !== "CLIENT") {
    throw new ApiError(403, "Only clients can manage employee reviews");
  }

  return user;
}

// ==========================================
// CREATE EMPLOYEE REVIEW
// POST /api/v1/employee-reviews
// ACCESS: CLIENT ONLY
// ==========================================

export async function createReview(req: Request, res: Response) {
  // Verify authenticated client.

  const client = requireClient(req);

  // Validate request body.

  const input = createEmployeeReviewSchema.parse(req.body);

  // Create employee review.

  const review = await employeeReviewService.createEmployeeReview(
    client.id,
    input,
  );

  return res.status(201).json({
    success: true,

    message: "Employee review submitted successfully",

    data: review,
  });
}

// ==========================================
// UPDATE EMPLOYEE REVIEW
// PATCH /api/v1/employee-reviews/:id
// ACCESS: REVIEW OWNER ONLY
// ==========================================

export async function updateReview(req: Request, res: Response) {
  // Verify authenticated client.

  const client = requireClient(req);

  // Validate review ID.

  const { id } = employeeReviewIdParamsSchema.parse(req.params);

  // Validate request body.

  const input = updateEmployeeReviewSchema.parse(req.body);

  // Update existing employee review.

  const review = await employeeReviewService.updateEmployeeReview(
    client.id,
    id,
    input,
  );

  return res.status(200).json({
    success: true,

    message: "Employee review updated successfully",

    data: review,
  });
}

// ==========================================
// GET MY REVIEWS
// GET /api/v1/employee-reviews/mine
// ACCESS: CLIENT ONLY
// ==========================================

export async function getMyReviews(req: Request, res: Response) {
  // Verify authenticated client.

  const client = requireClient(req);

  // Validate pagination query.

  const query = employeeReviewQuerySchema.parse(req.query);

  // Get reviews submitted by this client.

  const result = await employeeReviewService.getMyReviews(client.id, query);

  return res.status(200).json({
    success: true,

    message: "Your employee reviews fetched successfully",

    data: result,
  });
}

// ==========================================
// GET REVIEW BY APPLICATION ID
// GET /api/v1/employee-reviews/application/:applicationId
// ACCESS: APPLICATION OWNER ONLY
// ==========================================

export async function getApplicationReview(req: Request, res: Response) {
  // Verify authenticated client.

  const client = requireClient(req);

  // Validate application ID.

  const { applicationId } = applicationReviewParamsSchema.parse(req.params);

  // Get review associated with application.

  const review = await employeeReviewService.getReviewByApplication(
    client.id,
    applicationId,
  );

  return res.status(200).json({
    success: true,

    message: review
      ? "Application review fetched successfully"
      : "No review found for this application",

    data: review,
  });
}

// ==========================================
// GET PUBLIC EMPLOYEE REVIEWS
// GET /api/v1/employee-reviews/employee/:employeeId
// ACCESS: PUBLIC
// ==========================================

export async function getEmployeeReviews(req: Request, res: Response) {
  // Validate employee ID.

  const { employeeId } = employeeReviewParamsSchema.parse(req.params);

  // Validate pagination query.

  const query = employeeReviewQuerySchema.parse(req.query);

  // Fetch public employee reviews.

  const result = await employeeReviewService.getEmployeeReviews(
    employeeId,
    query,
  );

  return res.status(200).json({
    success: true,

    message: "Employee reviews fetched successfully",

    data: result,
  });
}

// ==========================================
// GET EMPLOYEE RATING SUMMARY
// GET /api/v1/employee-reviews/employee/:employeeId/summary
// ACCESS: PUBLIC
// ==========================================

export async function getEmployeeReviewSummary(req: Request, res: Response) {
  // Validate employee ID.

  const { employeeId } = employeeReviewParamsSchema.parse(req.params);

  // Fetch employee rating summary.
  // Includes:
  // - Average rating
  // - Total reviews
  // - Rating distribution
  // - Rating percentages

  const summary =
    await employeeReviewService.getEmployeeReviewSummary(employeeId);

  return res.status(200).json({
    success: true,

    message: "Employee rating summary fetched successfully",

    data: summary,
  });
}
