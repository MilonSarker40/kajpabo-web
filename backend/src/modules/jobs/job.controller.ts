import type { Request, Response } from "express";

import { ApiError } from "../../utils/api-error";

import {
  createJobSchema,
  updateJobSchema,
  jobSearchSchema,
  createJobPostingDraftSchema,
  saveJobPostingStepSchema,
  jobPostingIdSchema,
  TOTAL_JOB_POSTING_STEPS,
} from "./job.validation";

import * as jobService from "./job.service";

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
// GET AUTHENTICATED CLIENT
// ==========================================

function getClient(req: Request) {
  const authReq = req as AuthenticatedRequest;

  const user = authReq.user;

  if (!user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  if (user.role !== "CLIENT") {
    throw new ApiError(403, "Only clients can manage jobs");
  }

  return user;
}

// ==========================================
// GET SAFE ROUTE PARAMETER
// ==========================================

function getParam(req: Request, key: string): string {
  const value = req.params[key];

  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (
    Array.isArray(value) &&
    value.length === 1 &&
    typeof value[0] === "string" &&
    value[0].trim()
  ) {
    return value[0].trim();
  }

  throw new ApiError(400, `Invalid route parameter: ${key}`);
}

// ==========================================
// GET VALID JOB ID
// ==========================================

function getJobId(req: Request): string {
  return jobPostingIdSchema.parse(getParam(req, "id"));
}

// ==========================================
// PUBLIC: LIST PUBLISHED JOBS
// GET /api/v1/jobs
// ==========================================

export async function listJobs(req: Request, res: Response) {
  // Validate Search, Filter and Pagination
  const query = jobSearchSchema.parse(req.query);

  // Fetch Published Jobs
  const result = await jobService.listPublishedJobs(query);

  return res.status(200).json({
    success: true,

    message: "Jobs fetched successfully",

    data: result,
  });
}

// ==========================================
// PUBLIC: GET SINGLE PUBLISHED JOB
// GET /api/v1/jobs/:id
// SUPPORTS: JOB ID OR SLUG
// ==========================================

export async function getJob(req: Request, res: Response) {
  // Public details supports both ID and slug.
  const id = getParam(req, "id");

  const job = await jobService.getPublishedJob(id);

  return res.status(200).json({
    success: true,

    message: "Job fetched successfully",

    data: job,
  });
}

// ==========================================
// CLIENT: CREATE JOB
// POST /api/v1/jobs
// EXISTING SINGLE-REQUEST API
// ==========================================

export async function createJob(req: Request, res: Response) {
  const client = getClient(req);

  const input = createJobSchema.parse(req.body);

  const job = await jobService.createJob(client.id, input);

  return res.status(201).json({
    success: true,

    message: "Job created as draft",

    data: job,
  });
}

// ==========================================
// CLIENT: CREATE JOB POSTING DRAFT
// POST /api/v1/jobs/drafts
// STEP 1: BASIC INFORMATION
// ==========================================

export async function createJobPostingDraft(req: Request, res: Response) {
  // Validate Authenticated Client
  const client = getClient(req);

  // Validate Step 1 Information
  const input = createJobPostingDraftSchema.parse(req.body);

  // Create Job Draft
  const job = await jobService.createJobPostingDraft(client.id, input);

  return res.status(201).json({
    success: true,

    message: "Step 1 saved successfully",

    data: job,
  });
}

// ==========================================
// CLIENT: GET JOB POSTING DRAFT
// GET /api/v1/jobs/drafts/:id
// RESTORE SAVED JOB INFORMATION
// ==========================================

export async function getJobPostingDraft(req: Request, res: Response) {
  // Validate Authenticated Client
  const client = getClient(req);

  // Validate Job ID
  const jobId = getJobId(req);

  // Fetch Client-Owned Draft
  const job = await jobService.getJobPostingDraft(jobId, client.id);

  return res.status(200).json({
    success: true,

    message: "Job posting draft loaded successfully",

    data: job,
  });
}

// ==========================================
// CLIENT: SAVE JOB POSTING STEP
// PATCH /api/v1/jobs/drafts/:id/step
// SUPPORTS STEPS 1, 2, 3 AND 4
// ==========================================

export async function saveJobPostingStep(req: Request, res: Response) {
  // Validate Authenticated Client
  const client = getClient(req);

  // Validate Job ID
  const jobId = getJobId(req);

  // Validate Step Number and Step Data
  const input = saveJobPostingStepSchema.parse(req.body);

  // Save Current Step
  const job = await jobService.saveJobPostingStep(jobId, client.id, input);

  return res.status(200).json({
    success: true,

    message: `Step ${input.step} saved successfully`,

    data: job,
  });
}

// ==========================================
// CLIENT: UPDATE EXISTING JOB
// PATCH /api/v1/jobs/:id
// ==========================================

export async function updateJob(req: Request, res: Response) {
  // Validate Authenticated Client
  const client = getClient(req);

  // Validate Job ID
  const jobId = getJobId(req);

  // Validate Updated Fields
  const input = updateJobSchema.parse(req.body);

  // Update Client-Owned Job
  const job = await jobService.updateJob(jobId, client.id, input);

  return res.status(200).json({
    success: true,

    message:
      job.status === "PENDING"
        ? "Job updated and submitted for admin review"
        : "Job updated successfully",

    data: job,
  });
}

// ==========================================
// CLIENT: SUBMIT JOB FOR ADMIN REVIEW
// POST /api/v1/jobs/:id/submit
// STEP 5: FINAL SUBMISSION
// ==========================================

export async function submitJob(req: Request, res: Response) {
  // Validate Authenticated Client
  const client = getClient(req);

  // Validate Job ID
  const jobId = getJobId(req);

  // Submit Completed Job for Review
  const job = await jobService.submitJob(jobId, client.id);

  return res.status(200).json({
    success: true,

    message:
      "Job submitted successfully! Your job is now awaiting admin approval.",

    data: job,
  });
}

// ==========================================
// CLIENT: CLOSE JOB
// POST /api/v1/jobs/:id/close
// ==========================================

export async function closeJob(req: Request, res: Response) {
  // Validate Authenticated Client
  const client = getClient(req);

  // Validate Job ID
  const jobId = getJobId(req);

  // Close Client-Owned Job
  const job = await jobService.closeJob(jobId, client.id);

  return res.status(200).json({
    success: true,

    message: "Job closed successfully",

    data: job,
  });
}

// ==========================================
// CLIENT: LIST OWN JOBS
// GET /api/v1/jobs/mine/list
// ==========================================

export async function listMine(req: Request, res: Response) {
  // Validate Authenticated Client
  const client = getClient(req);

  // Fetch Client's Jobs
  const jobs = await jobService.listMyJobs(client.id);

  return res.status(200).json({
    success: true,

    message: "Your jobs fetched successfully",

    data: jobs,
  });
}

// ==========================================
// JOB POSTING PROGRESS HELPER
// AVAILABLE FOR FUTURE CONTROLLER USE
// ==========================================

export function getJobPostingProgress(completedSteps: number) {
  return {
    completedSteps,

    currentStep: Math.min(completedSteps + 1, TOTAL_JOB_POSTING_STEPS),

    totalSteps: TOTAL_JOB_POSTING_STEPS,
  };
}
