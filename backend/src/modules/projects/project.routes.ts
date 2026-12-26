import { Router } from "express";

import * as projectController from "./project.controller";

import { authenticate } from "../../middleware/auth.middleware";
import { asyncHandler } from "../../utils/async-handler";

const router = Router();

// ==========================================
// PUBLIC ROUTES
// ==========================================

// GET /api/v1/projects
// Get all open projects
router.get("/", asyncHandler(projectController.listProjects));

// ==========================================
// CLIENT: MY PROJECTS
// ==========================================

// GET /api/v1/projects/mine/list
router.get(
  "/mine/list",
  authenticate,
  asyncHandler(projectController.listMine),
);

// ==========================================
// EMPLOYEE: MY PROPOSALS
// ==========================================

// GET /api/v1/projects/mine/proposals
router.get(
  "/mine/proposals",
  authenticate,
  asyncHandler(projectController.listMyProposals),
);

// ==========================================
// CLIENT: CREATE PROJECT
// ==========================================

// POST /api/v1/projects
router.post("/", authenticate, asyncHandler(projectController.createProject));

// ==========================================
// CLIENT: UPDATE PROJECT
// ==========================================

// PATCH /api/v1/projects/:id
router.patch(
  "/:id",
  authenticate,
  asyncHandler(projectController.updateProject),
);

// ==========================================
// CLIENT: SUBMIT PROJECT FOR ADMIN REVIEW
// ==========================================

// POST /api/v1/projects/:id/submit
router.post(
  "/:id/submit",
  authenticate,
  asyncHandler(projectController.submitProject),
);

// ==========================================
// EMPLOYEE: CREATE PROPOSAL
// ==========================================

// POST /api/v1/projects/:id/proposals
router.post(
  "/:id/proposals",
  authenticate,
  asyncHandler(projectController.createProposal),
);

// ==========================================
// CLIENT: LIST PROJECT PROPOSALS
// ==========================================

// GET /api/v1/projects/:id/proposals
router.get(
  "/:id/proposals",
  authenticate,
  asyncHandler(projectController.listProposals),
);

// ==========================================
// CLIENT: ACCEPT / REJECT PROPOSAL
// ==========================================

// PATCH /api/v1/projects/:id/proposals/:proposalId
router.patch(
  "/:id/proposals/:proposalId",
  authenticate,
  asyncHandler(projectController.decideProposal),
);

// ==========================================
// PUBLIC: PROJECT DETAILS
// Dynamic route must remain last
// ==========================================

// GET /api/v1/projects/:id
router.get("/:id", asyncHandler(projectController.getProject));

export default router;
