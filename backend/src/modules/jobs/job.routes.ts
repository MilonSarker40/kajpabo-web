import { Router } from "express";

import * as jobController from "./job.controller";

import { authenticate } from "../../middleware/auth.middleware";
import { asyncHandler } from "../../utils/async-handler";

// ==========================================
// JOB ROUTER
// ==========================================

const router = Router();

// ==========================================
// PUBLIC ROUTES
// ==========================================

// GET /api/v1/jobs
// List published jobs with search,
// filters and pagination.

router.get("/", asyncHandler(jobController.listJobs));

// ==========================================
// CLIENT: MY JOBS
// ==========================================

// GET /api/v1/jobs/mine/list
// Get all jobs posted by the authenticated client.

router.get("/mine/list", authenticate, asyncHandler(jobController.listMine));

// ==========================================
// MULTI-STEP JOB POSTING ROUTES
// CLIENT ONLY
// ==========================================

// ==========================================
// STEP 1: CREATE JOB POSTING DRAFT
// ==========================================

// POST /api/v1/jobs/drafts
// Save basic information and generate a job ID.

router.post(
  "/drafts",
  authenticate,
  asyncHandler(jobController.createJobPostingDraft),
);

// ==========================================
// RESTORE JOB POSTING DRAFT
// ==========================================

// GET /api/v1/jobs/drafts/:id
// Fetch existing saved job information.
// Used when continuing an incomplete job posting.

router.get(
  "/drafts/:id",
  authenticate,
  asyncHandler(jobController.getJobPostingDraft),
);

// ==========================================
// SAVE INDIVIDUAL JOB POSTING STEP
// ==========================================

// PATCH /api/v1/jobs/drafts/:id/step
//
// Step 1: Basic Information
// Step 2: Education & Experience
// Step 3: Salary & Application Deadline
// Step 4: Skills, Requirements & Benefits

router.patch(
  "/drafts/:id/step",
  authenticate,
  asyncHandler(jobController.saveJobPostingStep),
);

// ==========================================
// CREATE JOB
// EXISTING SINGLE-REQUEST API
// ==========================================

// POST /api/v1/jobs
// Create a job with DRAFT status.

router.post("/", authenticate, asyncHandler(jobController.createJob));

// ==========================================
// UPDATE EXISTING JOB
// ==========================================

// PATCH /api/v1/jobs/:id
// Update client-owned job.
//
// Supported statuses:
// DRAFT (completed)
// REJECTED
// PUBLISHED

router.patch("/:id", authenticate, asyncHandler(jobController.updateJob));

// ==========================================
// STEP 5: SUBMIT JOB FOR ADMIN REVIEW
// ==========================================

// POST /api/v1/jobs/:id/submit
//
// Validate all job posting steps.
// Change job status from DRAFT or REJECTED
// to PENDING.

router.post("/:id/submit", authenticate, asyncHandler(jobController.submitJob));

// ==========================================
// CLOSE JOB
// ==========================================

// POST /api/v1/jobs/:id/close
// Change job status to CLOSED.

router.post("/:id/close", authenticate, asyncHandler(jobController.closeJob));

// ==========================================
// PUBLIC DYNAMIC ROUTE
// KEEP THIS ROUTE LAST
// ==========================================

// GET /api/v1/jobs/:id
// Fetch published job by UUID or slug.

router.get("/:id", asyncHandler(jobController.getJob));

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
