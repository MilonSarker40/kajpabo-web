"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const jobController = __importStar(require("./job.controller"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const async_handler_1 = require("../../utils/async-handler");
// ==========================================
// JOB ROUTER
// ==========================================
const router = (0, express_1.Router)();
// ==========================================
// PUBLIC ROUTES
// ==========================================
// GET /api/v1/jobs
// Get all published jobs
router.get("/", (0, async_handler_1.asyncHandler)(jobController.listJobs));
// GET /api/v1/jobs/:id
// Get single published job
// Keep this dynamic route after specific routes.
// ==========================================
// CLIENT ROUTES
// ==========================================
// GET /api/v1/jobs/mine/list
// Get authenticated client's jobs
router.get("/mine/list", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(jobController.listMine));
// POST /api/v1/jobs
// Create a new job
router.post("/", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(jobController.createJob));
// PATCH /api/v1/jobs/:id
// Update an existing job
router.patch("/:id", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(jobController.updateJob));
// POST /api/v1/jobs/:id/submit
// Submit job for admin review
router.post("/:id/submit", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(jobController.submitJob));
// POST /api/v1/jobs/:id/close
// Close an existing job
router.post("/:id/close", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(jobController.closeJob));
// ==========================================
// PUBLIC DYNAMIC ROUTE
// ==========================================
// GET /api/v1/jobs/:id
// Keep this route LAST
router.get("/:id", (0, async_handler_1.asyncHandler)(jobController.getJob));
// ==========================================
// EXPORT ROUTER
// ==========================================
exports.default = router;
//# sourceMappingURL=job.routes.js.map