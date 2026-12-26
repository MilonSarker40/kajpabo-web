import {
  Router,
  type Request,
  type Response,
  type NextFunction,
} from "express";

import * as applicationController from "./application.controller";

import { authenticate } from "../../middleware/auth.middleware";
import { uploadApplicationResume } from "../../middleware/upload.middleware";

import { asyncHandler } from "../../utils/async-handler";
import { ApiError } from "../../utils/api-error";

const router = Router();

// ==========================================
// AUTHENTICATION
// ==========================================

router.use(authenticate);

// ==========================================
// EMPLOYEE ROLE CHECK
// ==========================================

const employeeOnly = (req: Request, _res: Response, next: NextFunction) => {
  const user = (
    req as Request & {
      user?: {
        role?: string;
      };
    }
  ).user;

  if (!user || user.role !== "EMPLOYEE") {
    return next(
      new ApiError(403, "Only employees can upload application resumes"),
    );
  }

  next();
};

// ==========================================
// APPLICATION RESUME UPLOAD
// ==========================================

router.post(
  "/resume-upload",
  employeeOnly,
  uploadApplicationResume,
  asyncHandler(applicationController.uploadApplicationResume),
);

// ==========================================
// APPLICATION DRAFT ROUTES
// ==========================================

router.get("/draft/:jobId", asyncHandler(applicationController.getDraft));

router.put("/draft/:jobId", asyncHandler(applicationController.saveDraft));

router.delete("/draft/:jobId", asyncHandler(applicationController.deleteDraft));

// ==========================================
// APPLICATION ROUTES
// ==========================================

router.post("/", asyncHandler(applicationController.apply));

router.get("/mine/list", asyncHandler(applicationController.listMine));

router.get("/job/:jobId", asyncHandler(applicationController.listForJob));

router.patch("/:id/status", asyncHandler(applicationController.updateStatus));

router.post("/:id/withdraw", asyncHandler(applicationController.withdraw));

export default router;
