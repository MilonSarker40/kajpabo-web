import { Router, type RequestHandler } from "express";
import * as profileController from "./profile.controller";
import { authenticate } from "../../middleware/auth.middleware";
import { uploadProfileAvatar } from "../../middleware/upload.middleware";
import { asyncHandler } from "../../utils/async-handler";
import { ApiError } from "../../utils/api-error";

const router = Router();

// ==========================================
// EMPLOYEE ROLE GUARD
// ==========================================
const requireEmployee: RequestHandler = (req, _res, next) => {
  if (!req.user?.id) {
    return next(new ApiError(401, "Authentication required"));
  }

  if (req.user.role !== "EMPLOYEE") {
    return next(
      new ApiError(403, "Only employees can manage employee profiles"),
    );
  }

  return next();
};

// ==========================================
// GET MY PROFILE
// ==========================================
router.get(
  "/me",
  authenticate,
  requireEmployee,
  asyncHandler(profileController.getMe),
);

// ==========================================
// CREATE / UPDATE MY PROFILE
// ==========================================
router.patch(
  "/me",
  authenticate,
  requireEmployee,
  asyncHandler(profileController.updateMe),
);

// ==========================================
// UPDATE PROFILE PROGRESS
// ==========================================
router.patch(
  "/me/progress",
  authenticate,
  requireEmployee,
  asyncHandler(profileController.updateProgress),
);

// ==========================================
// UPLOAD / UPDATE PROFILE AVATAR
// ==========================================
router.patch(
  "/me/avatar",
  authenticate,
  requireEmployee,
  uploadProfileAvatar,
  asyncHandler(profileController.uploadAvatar),
);

// ==========================================
// REMOVE PROFILE AVATAR
// ==========================================
router.delete(
  "/me/avatar",
  authenticate,
  requireEmployee,
  asyncHandler(profileController.removeAvatar),
);

// ==========================================
// PUBLIC EMPLOYEE PROFILE
// ==========================================
router.get("/:userId", asyncHandler(profileController.getPublic));

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
