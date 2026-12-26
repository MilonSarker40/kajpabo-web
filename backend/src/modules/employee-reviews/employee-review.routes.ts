import { Router } from "express";

import * as employeeReviewController from "./employee-review.controller";

import { authenticate } from "../../middleware/auth.middleware";
import { asyncHandler } from "../../utils/async-handler";

// ==========================================
// EMPLOYEE REVIEW ROUTER
// ==========================================

const router = Router();

// ==========================================
// PUBLIC ROUTES
// ==========================================

// ==========================================
// GET EMPLOYEE RATING SUMMARY
// GET /api/v1/employee-reviews/employee/:employeeId/summary
// ACCESS: PUBLIC
// ==========================================

// Returns:
// - Average rating
// - Total reviews
// - Rating distribution
// - Rating percentages

router.get(
  "/employee/:employeeId/summary",
  asyncHandler(employeeReviewController.getEmployeeReviewSummary),
);

// ==========================================
// GET PUBLIC EMPLOYEE REVIEWS
// GET /api/v1/employee-reviews/employee/:employeeId
// ACCESS: PUBLIC
// ==========================================

// Returns paginated reviews for an employee.

router.get(
  "/employee/:employeeId",
  asyncHandler(employeeReviewController.getEmployeeReviews),
);

// ==========================================
// AUTHENTICATED CLIENT ROUTES
// ==========================================

// ==========================================
// GET MY REVIEWS
// GET /api/v1/employee-reviews/mine
// ACCESS: CLIENT ONLY
// ==========================================

// Get all reviews submitted by
// the authenticated client.

router.get(
  "/mine",
  authenticate,
  asyncHandler(employeeReviewController.getMyReviews),
);

// ==========================================
// GET APPLICATION REVIEW
// GET /api/v1/employee-reviews/application/:applicationId
// ACCESS: JOB OWNER ONLY
// ==========================================

// Check whether the client has already
// reviewed an accepted application.

router.get(
  "/application/:applicationId",
  authenticate,
  asyncHandler(employeeReviewController.getApplicationReview),
);

// ==========================================
// CREATE EMPLOYEE REVIEW
// POST /api/v1/employee-reviews
// ACCESS: CLIENT ONLY
// ==========================================

// Submit rating and optional comment
// for an accepted application.

router.post(
  "/",
  authenticate,
  asyncHandler(employeeReviewController.createReview),
);

// ==========================================
// UPDATE EMPLOYEE REVIEW
// PATCH /api/v1/employee-reviews/:id
// ACCESS: REVIEW OWNER ONLY
// ==========================================

// Update an existing review.
// Only the original client can update it.

router.patch(
  "/:id",
  authenticate,
  asyncHandler(employeeReviewController.updateReview),
);

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
