import { Router, type RequestHandler } from "express";

import { authenticate } from "../../middleware/auth.middleware";
import { uploadResume } from "../../middleware/upload.middleware";

import * as resumeController from "./resume.controller";

const router = Router();

// ==========================================
// ASYNC HANDLER
// Express 4 async error handling
// ==========================================

const asyncHandler = (handler: RequestHandler): RequestHandler => {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
};

// ==========================================
// AUTHENTICATION
// All resume routes require authentication
// ==========================================

router.use(authenticate);

// ==========================================
// UPLOAD RESUME
// POST /api/v1/resumes
// ==========================================

router.post(
  "/",
  uploadResume,
  asyncHandler(resumeController.uploadResumeController),
);

// ==========================================
// GET MY RESUMES
// GET /api/v1/resumes
// ==========================================

router.get("/", asyncHandler(resumeController.getMyResumesController));

// ==========================================
// SET DEFAULT RESUME
// PATCH /api/v1/resumes/:id/default
// ==========================================

router.patch(
  "/:id/default",
  asyncHandler(resumeController.setDefaultResumeController),
);

// ==========================================
// DELETE RESUME
// DELETE /api/v1/resumes/:id
// ==========================================

router.delete("/:id", asyncHandler(resumeController.deleteResumeController));

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
