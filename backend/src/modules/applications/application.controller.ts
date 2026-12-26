import type { Request, Response } from "express";

import { ApiError } from "../../utils/api-error";

import {
  createApplicationSchema,
  updateApplicationStatusSchema,
} from "./application.validation";

import { saveApplicationDraftSchema } from "./application-draft.validation";

import * as applicationService from "./application.service";
import * as applicationDraftService from "./application-draft.service";
import * as applicationResumeService from "./application-resume.service";

// ==========================================
// AUTHENTICATED USER
// ==========================================

type AuthenticatedRequest = Request & {
  user?: {
    id: string;
    role: string;
  };
};

function requireUser(req: AuthenticatedRequest) {
  if (!req.user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  return req.user;
}

// ==========================================
// ROLE VALIDATION
// ==========================================

function requireRole(req: AuthenticatedRequest, role: "EMPLOYEE" | "CLIENT") {
  const user = requireUser(req);

  if (user.role !== role) {
    throw new ApiError(
      403,
      `Only ${role.toLowerCase()} accounts can perform this action`,
    );
  }

  return user;
}

// ==========================================
// ROUTE PARAMETER
// ==========================================

function getParam(req: Request, key: string): string {
  const value = req.params[key];

  if (typeof value === "string" && value.trim()) {
    return value.trim();
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    const param = value[0].trim();

    if (param) {
      return param;
    }
  }

  throw new ApiError(400, `Invalid route parameter: ${key}`);
}

// ==========================================
// UPLOAD APPLICATION-ONLY RESUME
// EMPLOYEE ONLY
// ==========================================

export async function uploadApplicationResume(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "EMPLOYEE");

  if (!req.file) {
    throw new ApiError(400, "Please upload a PDF resume");
  }

  const resume = await applicationResumeService.createApplicationResumeUpload(
    user.id,
    req.file,
  );

  return res.status(201).json({
    success: true,
    message: "Application resume uploaded successfully",
    data: resume,
  });
}

// ==========================================
// APPLY FOR JOB
// EMPLOYEE ONLY
// ==========================================

export async function apply(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "EMPLOYEE");

  const input = createApplicationSchema.parse(req.body);

  const application = await applicationService.createApplication(
    user.id,
    input,
  );

  return res.status(201).json({
    success: true,
    message: "Application submitted successfully",
    data: application,
  });
}

// ==========================================
// LIST MY APPLICATIONS
// EMPLOYEE ONLY
// ==========================================

export async function listMine(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "EMPLOYEE");

  const applications = await applicationService.listMyApplications(user.id);

  return res.status(200).json({
    success: true,
    message: "Your applications fetched successfully",
    data: applications,
  });
}

// ==========================================
// LIST APPLICATIONS FOR CLIENT'S JOB
// CLIENT ONLY
// ==========================================

export async function listForJob(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "CLIENT");

  const jobId = getParam(req, "jobId");

  const applications = await applicationService.listApplicationsForEmployer(
    user.id,
    jobId,
  );

  return res.status(200).json({
    success: true,
    message: "Job applications fetched successfully",
    data: applications,
  });
}

// ==========================================
// UPDATE APPLICATION STATUS
// CLIENT ONLY
// ==========================================

export async function updateStatus(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "CLIENT");

  const input = updateApplicationStatusSchema.parse(req.body);
  const applicationId = getParam(req, "id");

  const application = await applicationService.updateApplicationStatus(
    user.id,
    applicationId,
    input,
  );

  return res.status(200).json({
    success: true,
    message: "Application status updated successfully",
    data: application,
  });
}

// ==========================================
// WITHDRAW APPLICATION
// EMPLOYEE ONLY
// ==========================================

export async function withdraw(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "EMPLOYEE");

  const applicationId = getParam(req, "id");

  const application = await applicationService.withdrawApplication(
    user.id,
    applicationId,
  );

  return res.status(200).json({
    success: true,
    message: "Application withdrawn successfully",
    data: application,
  });
}

// ==========================================
// GET APPLICATION DRAFT
// EMPLOYEE ONLY
// ==========================================

export async function getDraft(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "EMPLOYEE");

  const jobId = getParam(req, "jobId");

  const draft = await applicationDraftService.getApplicationDraft(
    user.id,
    jobId,
  );

  return res.status(200).json({
    success: true,
    message: draft
      ? "Application draft loaded successfully"
      : "No application draft found",
    data: draft,
  });
}

// ==========================================
// SAVE APPLICATION DRAFT
// EMPLOYEE ONLY
// ==========================================

export async function saveDraft(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "EMPLOYEE");

  const jobId = getParam(req, "jobId");

  const input = saveApplicationDraftSchema.parse(req.body);

  const draft = await applicationDraftService.saveApplicationDraft(
    user.id,
    jobId,
    input,
  );

  return res.status(200).json({
    success: true,
    message: "Application draft saved successfully",
    data: draft,
  });
}

// ==========================================
// DELETE APPLICATION DRAFT
// EMPLOYEE ONLY
// ==========================================

export async function deleteDraft(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "EMPLOYEE");

  const jobId = getParam(req, "jobId");

  const result = await applicationDraftService.deleteApplicationDraft(
    user.id,
    jobId,
  );

  return res.status(200).json({
    success: true,
    message: "Application draft deleted successfully",
    data: result,
  });
}
