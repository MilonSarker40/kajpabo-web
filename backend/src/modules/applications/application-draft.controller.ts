import type { Request, Response } from "express";

import { ApiError } from "../../utils/api-error";

import { saveApplicationDraftSchema } from "./application-draft.validation";
import * as applicationDraftService from "./application-draft.service";

// ==========================================
// AUTHENTICATED REQUEST
// ==========================================

type AuthenticatedRequest = Request & {
  user?: {
    id: string;
    role: string;
  };
};

// ==========================================
// AUTH USER
// ==========================================

function requireEmployee(req: AuthenticatedRequest) {
  const user = req.user;

  if (!user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  if (user.role !== "EMPLOYEE") {
    throw new ApiError(403, "Only employees can manage drafts");
  }

  return user;
}

// ==========================================
// GET JOB ID
// ==========================================

function getJobId(req: Request): string {
  const jobId = req.params.jobId;

  if (typeof jobId !== "string" || !jobId.trim()) {
    throw new ApiError(400, "Invalid job ID");
  }

  return jobId.trim();
}

// ==========================================
// GET APPLICATION DRAFT
// ==========================================

export async function getDraft(req: Request, res: Response) {
  const user = requireEmployee(req as AuthenticatedRequest);

  const jobId = getJobId(req);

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
// ==========================================

export async function saveDraft(req: Request, res: Response) {
  const user = requireEmployee(req as AuthenticatedRequest);

  const jobId = getJobId(req);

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
// ==========================================

export async function deleteDraft(req: Request, res: Response) {
  const user = requireEmployee(req as AuthenticatedRequest);

  const jobId = getJobId(req);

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
