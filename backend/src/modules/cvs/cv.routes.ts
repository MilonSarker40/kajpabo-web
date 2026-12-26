import { Router, type RequestHandler } from "express";

import { authenticate } from "../../middleware/auth.middleware";

import * as cvController from "./cv.controller";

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
// All CV routes require authentication
// ==========================================

router.use(authenticate);

// ==========================================
// CREATE CV
// POST /api/v1/cvs
// ==========================================

router.post("/", asyncHandler(cvController.createCV));

// ==========================================
// GET MY CVS
// GET /api/v1/cvs
// ==========================================

router.get("/", asyncHandler(cvController.getMyCVs));

// ==========================================
// GET SINGLE CV
// GET /api/v1/cvs/:id
// ==========================================

router.get("/:id", asyncHandler(cvController.getCVById));

// ==========================================
// UPDATE CV
// PATCH /api/v1/cvs/:id
// ==========================================

router.patch("/:id", asyncHandler(cvController.updateCV));

// ==========================================
// DELETE CV
// DELETE /api/v1/cvs/:id
// ==========================================

router.delete("/:id", asyncHandler(cvController.deleteCV));

// ==========================================
// EXPORT ROUTER
// ==========================================

export default router;
