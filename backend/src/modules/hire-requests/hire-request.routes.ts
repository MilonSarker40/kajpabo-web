import { Router } from "express";

import * as controller from "./hire-request.controller";

import { authenticate } from "../../middleware/auth.middleware";
import { asyncHandler } from "../../utils/async-handler";

const router = Router();

// ==========================================
// AUTHENTICATION
// ALL HIRE REQUEST ROUTES ARE PROTECTED
// ==========================================

router.use(authenticate);

// ==========================================
// CLIENT: CREATE HIRE REQUEST
// POST /api/v1/hire-requests
// ==========================================

router.post("/", asyncHandler(controller.create));

// ==========================================
// CLIENT / EMPLOYEE: GET MY HIRE REQUESTS
// GET /api/v1/hire-requests/mine
// ==========================================

router.get("/mine", asyncHandler(controller.mine));

// ==========================================
// EMPLOYEE: ACCEPT / REJECT HIRE REQUEST
// PATCH /api/v1/hire-requests/:id/respond
// ==========================================

router.patch("/:id/respond", asyncHandler(controller.respond));

// ==========================================
// CLIENT: CANCEL HIRE REQUEST
// PATCH /api/v1/hire-requests/:id/cancel
// ==========================================

router.patch("/:id/cancel", asyncHandler(controller.cancel));

// ==========================================
// DEFAULT EXPORT
// ==========================================

export default router;
