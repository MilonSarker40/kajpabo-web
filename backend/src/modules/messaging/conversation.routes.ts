import { Router } from "express";

import * as conversationController from "./conversation.controller";
import * as messageController from "./message.controller";

import { authenticate } from "../../middleware/auth.middleware";
import { asyncHandler } from "../../utils/async-handler";

const router = Router();

// All conversation routes require authentication.
router.use(authenticate);

// GET /conversations
router.get("/", asyncHandler(conversationController.list));

// GET /conversations/:id/messages
router.get("/:id/messages", asyncHandler(messageController.list));

// POST /conversations/:id/messages
router.post("/:id/messages", asyncHandler(messageController.create));

// PATCH /conversations/:id/read
router.patch("/:id/read", asyncHandler(messageController.read));

export default router;
