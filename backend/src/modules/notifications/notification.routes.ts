import { Router } from "express";
import * as notificationController from "./notification.controller";
import { authenticate } from "../../middleware/auth.middleware";
import { asyncHandler } from "../../utils/async-handler";

const router = Router();

// All notification routes require authentication.
router.use(authenticate);

// GET /notifications
router.get("/", asyncHandler(notificationController.list));

// PATCH /notifications/read-all
router.patch("/read-all", asyncHandler(notificationController.readAll));

// PATCH /notifications/:id/read
router.patch("/:id/read", asyncHandler(notificationController.read));

export default router;
