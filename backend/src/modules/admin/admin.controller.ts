import type { Request, Response } from "express";
import { ApiError } from "../../utils/api-error";
import * as adminService from "./admin.service";

import {
  reviewSchema,
  userListSchema,
  updateUserStatusSchema,
  reportListSchema,
  reviewReportSchema,
  skillListSchema,
  auditLogSchema,
} from "./admin.validation";

// ==========================================
// ADMIN REQUEST
// ==========================================

type AdminRequest = Request & {
  user?: {
    id: string;
    role: string;
  };
};

// ==========================================
// HELPERS
// ==========================================

function getAdminId(req: AdminRequest): string {
  if (!req.user?.id || req.user.role !== "ADMIN") {
    throw new ApiError(403, "Admin access required");
  }

  return req.user.id;
}

function getParam(req: Request, key: string): string {
  const value = req.params[key];

  if (typeof value === "string" && value.trim()) {
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  throw new ApiError(400, `Invalid route parameter: ${key}`);
}

function getIp(req: Request): string | undefined {
  return req.ip;
}

// ==========================================
// ADMIN DASHBOARD
// ==========================================

export async function dashboard(_req: Request, res: Response) {
  const data = await adminService.getDashboardStats();

  return res.status(200).json({
    success: true,
    message: "Admin dashboard statistics fetched",
    data,
  });
}

// ==========================================
// JOB MODERATION
// ==========================================

export async function pendingJobs(_req: Request, res: Response) {
  const data = await adminService.listPendingJobs();

  return res.status(200).json({
    success: true,
    message: "Pending jobs fetched",
    data,
  });
}

export async function reviewJob(req: Request, res: Response) {
  const adminId = getAdminId(req as AdminRequest);
  const jobId = getParam(req, "id");
  const input = reviewSchema.parse(req.body);

  const data = await adminService.reviewJob(adminId, jobId, input, getIp(req));

  return res.status(200).json({
    success: true,
    message:
      input.decision === "APPROVE"
        ? "Job approved successfully"
        : "Job rejected successfully",
    data,
  });
}

// ==========================================
// SKILL SERVICE MODERATION
// ==========================================

export async function skillServices(req: Request, res: Response) {
  const query = skillListSchema.parse(req.query);

  const data = await adminService.listSkillServices(query);

  return res.status(200).json({
    success: true,
    message: "Skill services fetched successfully",
    data,
  });
}

export async function pendingSkillServices(_req: Request, res: Response) {
  const data = await adminService.listPendingSkillServices();

  return res.status(200).json({
    success: true,
    message: "Pending skill services fetched successfully",
    data,
  });
}

export async function reviewSkillService(req: Request, res: Response) {
  const adminId = getAdminId(req as AdminRequest);
  const serviceId = getParam(req, "id");
  const input = reviewSchema.parse(req.body);

  const data = await adminService.reviewSkillService(
    adminId,
    serviceId,
    input,
    getIp(req),
  );

  return res.status(200).json({
    success: true,
    message:
      input.decision === "APPROVE"
        ? "Skill service approved successfully"
        : "Skill service rejected successfully",
    data,
  });
}

// ==========================================
// PROJECT MODERATION
// ==========================================

export async function pendingProjects(_req: Request, res: Response) {
  const data = await adminService.listPendingProjects();

  return res.status(200).json({
    success: true,
    message: "Pending projects fetched",
    data,
  });
}

export async function reviewProject(req: Request, res: Response) {
  const adminId = getAdminId(req as AdminRequest);
  const projectId = getParam(req, "id");
  const input = reviewSchema.parse(req.body);

  const data = await adminService.reviewProject(
    adminId,
    projectId,
    input,
    getIp(req),
  );

  return res.status(200).json({
    success: true,
    message:
      input.decision === "APPROVE"
        ? "Project approved successfully"
        : "Project rejected successfully",
    data,
  });
}

// ==========================================
// USER MANAGEMENT
// ==========================================

export async function users(req: Request, res: Response) {
  const query = userListSchema.parse(req.query);

  const data = await adminService.listUsers(query);

  return res.status(200).json({
    success: true,
    message: "Users fetched",
    data,
  });
}

export async function updateUserStatus(req: Request, res: Response) {
  const adminId = getAdminId(req as AdminRequest);
  const userId = getParam(req, "id");
  const input = updateUserStatusSchema.parse(req.body);

  const data = await adminService.updateUserStatus(
    adminId,
    userId,
    input,
    getIp(req),
  );

  return res.status(200).json({
    success: true,
    message: "User status updated successfully",
    data,
  });
}

// ==========================================
// REPORT MANAGEMENT
// ==========================================

export async function reports(req: Request, res: Response) {
  const query = reportListSchema.parse(req.query);

  const data = await adminService.listReports(query);

  return res.status(200).json({
    success: true,
    message: "Reports fetched",
    data,
  });
}

export async function reviewReport(req: Request, res: Response) {
  const adminId = getAdminId(req as AdminRequest);
  const reportId = getParam(req, "id");
  const input = reviewReportSchema.parse(req.body);

  const data = await adminService.reviewReport(
    adminId,
    reportId,
    input,
    getIp(req),
  );

  return res.status(200).json({
    success: true,
    message: "Report reviewed successfully",
    data,
  });
}

// ==========================================
// AUDIT LOGS
// ==========================================

export async function auditLogs(req: Request, res: Response) {
  const query = auditLogSchema.parse(req.query);

  const data = await adminService.listAuditLogs(query);

  return res.status(200).json({
    success: true,
    message: "Audit logs fetched",
    data,
  });
}
