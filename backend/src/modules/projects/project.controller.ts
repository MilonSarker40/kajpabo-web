import type { Request, Response } from "express";

import { ApiError } from "../../utils/api-error";

import {
  createProjectSchema,
  updateProjectSchema,
  projectSearchSchema,
  createProposalSchema,
  updateProposalSchema,
} from "./project.validation";

import * as projectService from "./project.service";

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
// AUTHENTICATED USER
// ==========================================

function requireUser(req: AuthenticatedRequest) {
  if (!req.user?.id) {
    throw new ApiError(401, "Authentication required");
  }

  return req.user;
}

// ==========================================
// ROLE VALIDATION
// ==========================================

function requireRole(req: AuthenticatedRequest, role: "CLIENT" | "EMPLOYEE") {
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
    return value;
  }

  if (Array.isArray(value) && typeof value[0] === "string") {
    return value[0];
  }

  throw new ApiError(400, `Invalid route parameter: ${key}`);
}

// ==========================================
// PUBLIC PROJECTS
// ==========================================

// GET /api/v1/projects

export async function listProjects(req: Request, res: Response) {
  const query = projectSearchSchema.parse(req.query);

  const result = await projectService.listOpenProjects(query);

  return res.status(200).json({
    success: true,
    message: "Projects fetched successfully",
    data: result,
  });
}

// ==========================================
// GET SINGLE PROJECT
// PUBLIC
// ==========================================

// GET /api/v1/projects/:id

export async function getProject(req: Request, res: Response) {
  const project = await projectService.getOpenProject(getParam(req, "id"));

  return res.status(200).json({
    success: true,
    message: "Project fetched successfully",
    data: project,
  });
}

// ==========================================
// CREATE PROJECT
// CLIENT ONLY
// ==========================================

// POST /api/v1/projects

export async function createProject(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "CLIENT");

  const input = createProjectSchema.parse(req.body);

  const project = await projectService.createProject(user.id, input);

  return res.status(201).json({
    success: true,
    message: "Project created as draft",
    data: project,
  });
}

// ==========================================
// UPDATE PROJECT
// CLIENT ONLY
// ==========================================

// PATCH /api/v1/projects/:id

export async function updateProject(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "CLIENT");

  const input = updateProjectSchema.parse(req.body);

  const project = await projectService.updateProject(
    getParam(req, "id"),
    user.id,
    input,
  );

  return res.status(200).json({
    success: true,
    message: "Project updated successfully",
    data: project,
  });
}

// ==========================================
// SUBMIT PROJECT FOR ADMIN REVIEW
// CLIENT ONLY
// ==========================================

// POST /api/v1/projects/:id/submit

export async function submitProject(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "CLIENT");

  const project = await projectService.submitProject(
    getParam(req, "id"),
    user.id,
  );

  return res.status(200).json({
    success: true,
    message: "Project submitted for admin review",
    data: project,
  });
}

// ==========================================
// LIST MY PROJECTS
// CLIENT ONLY
// ==========================================

// GET /api/v1/projects/mine/list

export async function listMine(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "CLIENT");

  const projects = await projectService.listMyProjects(user.id);

  return res.status(200).json({
    success: true,
    message: "Your projects fetched successfully",
    data: projects,
  });
}

// ==========================================
// CREATE PROPOSAL
// EMPLOYEE ONLY
// ==========================================

// POST /api/v1/projects/:id/proposals

export async function createProposal(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "EMPLOYEE");

  const input = createProposalSchema.parse(req.body);

  const proposal = await projectService.createProposal(
    user.id,
    getParam(req, "id"),
    input,
  );

  return res.status(201).json({
    success: true,
    message: "Proposal submitted successfully",
    data: proposal,
  });
}

// ==========================================
// LIST MY PROPOSALS
// EMPLOYEE ONLY
// ==========================================

// GET /api/v1/projects/mine/proposals

export async function listMyProposals(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "EMPLOYEE");

  const proposals = await projectService.listMyProposals(user.id);

  return res.status(200).json({
    success: true,
    message: "Your proposals fetched successfully",
    data: proposals,
  });
}

// ==========================================
// LIST PROJECT PROPOSALS
// CLIENT ONLY
// ==========================================

// GET /api/v1/projects/:id/proposals

export async function listProposals(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "CLIENT");

  const proposals = await projectService.listProjectProposals(
    user.id,
    getParam(req, "id"),
  );

  return res.status(200).json({
    success: true,
    message: "Proposals fetched successfully",
    data: proposals,
  });
}

// ==========================================
// ACCEPT / REJECT PROPOSAL
// CLIENT ONLY
// ==========================================

// PATCH /api/v1/projects/:id/proposals/:proposalId

export async function decideProposal(req: Request, res: Response) {
  const user = requireRole(req as AuthenticatedRequest, "CLIENT");

  const input = updateProposalSchema.parse(req.body);

  const proposal = await projectService.decideProposal(
    user.id,
    getParam(req, "id"),
    getParam(req, "proposalId"),
    input,
  );

  return res.status(200).json({
    success: true,
    message: `Proposal ${input.status.toLowerCase()} successfully`,
    data: proposal,
  });
}
