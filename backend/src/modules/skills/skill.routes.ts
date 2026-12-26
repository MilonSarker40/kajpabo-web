import { Router } from "express";

import * as controller from "./skill.controller";
import { authenticate } from "../../middleware/auth.middleware";
import { uploadSkillThumbnail } from "../../middleware/upload.middleware";
import { asyncHandler } from "../../utils/async-handler";

const router = Router();

// ==========================================
// EMPLOYEE: UPLOAD
// Authentication and account authorization must
// run before the file upload middleware.
// ==========================================

router.post(
  "/upload-thumbnail",
  authenticate,
  asyncHandler(controller.authorizeThumbnailUpload),
  uploadSkillThumbnail,
  asyncHandler(controller.uploadThumbnail),
);

// ==========================================
// EMPLOYEE: OWN SERVICES AND DRAFTS
// Static routes must come before /:id.
// ==========================================

router.get("/mine", authenticate, asyncHandler(controller.mine));
router.post("/draft", authenticate, asyncHandler(controller.createDraft));
router.post("/", authenticate, asyncHandler(controller.create));

// ==========================================
// EMPLOYEE: SERVICE ACTIONS
// ==========================================

router.post("/:id/submit", authenticate, asyncHandler(controller.submit));
router.patch("/:id/pause", authenticate, asyncHandler(controller.pause));
router.patch("/:id/resume", authenticate, asyncHandler(controller.resume));

router.patch("/:id", authenticate, asyncHandler(controller.update));
router.delete("/:id", authenticate, asyncHandler(controller.remove));

// ==========================================
// PUBLIC: APPROVED SERVICES
// ==========================================

router.get("/", asyncHandler(controller.list));
router.get("/:id", asyncHandler(controller.details));

export default router;
