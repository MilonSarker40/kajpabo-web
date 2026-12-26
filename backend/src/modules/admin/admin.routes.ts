import { Router } from "express";
import * as adminController from "./admin.controller";

import { authenticate } from "../../middleware/auth.middleware";
import { requireAdmin } from "../../middleware/admin.middleware";
import { asyncHandler } from "../../utils/async-handler";

const router = Router();

// ==========================================
// ADMIN AUTHENTICATION & AUTHORIZATION
// ==========================================

router.use(authenticate, requireAdmin);

// ==========================================
// DASHBOARD
// ==========================================

router.get("/dashboard", asyncHandler(adminController.dashboard));

// ==========================================
// JOB MODERATION
// ==========================================

router.get("/jobs/pending", asyncHandler(adminController.pendingJobs));

router.patch("/jobs/:id/review", asyncHandler(adminController.reviewJob));

// ==========================================
// SKILL SERVICE MODERATION
// ==========================================

// Get all skill services with filters and pagination
router.get("/skill-services", asyncHandler(adminController.skillServices));

// Get pending skill services
router.get(
  "/skill-services/pending",
  asyncHandler(adminController.pendingSkillServices),
);

// Approve or reject a skill service
router.patch(
  "/skill-services/:id/review",
  asyncHandler(adminController.reviewSkillService),
);

// ==========================================
// PROJECT MODERATION
// ==========================================

router.get("/projects/pending", asyncHandler(adminController.pendingProjects));

router.patch(
  "/projects/:id/review",
  asyncHandler(adminController.reviewProject),
);

// ==========================================
// USER MANAGEMENT
// ==========================================

router.get("/users", asyncHandler(adminController.users));

router.patch(
  "/users/:id/status",
  asyncHandler(adminController.updateUserStatus),
);

// ==========================================
// REPORT MANAGEMENT
// ==========================================

router.get("/reports", asyncHandler(adminController.reports));

router.patch("/reports/:id/review", asyncHandler(adminController.reviewReport));

// ==========================================
// AUDIT LOGS
// ==========================================

router.get("/audit-logs", asyncHandler(adminController.auditLogs));

export default router;
