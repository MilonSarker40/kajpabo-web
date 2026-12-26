import { Router } from "express";

import * as categoryController from "./job-category.controller";

import { authenticate } from "../../middleware/auth.middleware";
import { asyncHandler } from "../../utils/async-handler";

const router = Router();

// PUBLIC ROUTE
router.get("/active", asyncHandler(categoryController.getActiveCategories));

// ADMIN ROUTES
router.get(
  "/",
  authenticate,
  asyncHandler(categoryController.getAllCategories),
);

router.post("/", authenticate, asyncHandler(categoryController.createCategory));

router.patch(
  "/:id",
  authenticate,
  asyncHandler(categoryController.updateCategory),
);

router.delete(
  "/:id",
  authenticate,
  asyncHandler(categoryController.deleteCategory),
);

export default router;
