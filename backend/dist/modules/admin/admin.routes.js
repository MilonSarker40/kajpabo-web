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
const adminController = __importStar(require("./admin.controller"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const admin_middleware_1 = require("../../middleware/admin.middleware");
const async_handler_1 = require("../../utils/async-handler");
const router = (0, express_1.Router)();
// All admin routes require authentication and ADMIN role.
router.use(auth_middleware_1.authenticate, admin_middleware_1.requireAdmin);
// Dashboard
router.get("/dashboard", (0, async_handler_1.asyncHandler)(adminController.dashboard));
// Job moderation
router.get("/jobs/pending", (0, async_handler_1.asyncHandler)(adminController.pendingJobs));
router.patch("/jobs/:id/review", (0, async_handler_1.asyncHandler)(adminController.reviewJob));
// Project moderation
router.get("/projects/pending", (0, async_handler_1.asyncHandler)(adminController.pendingProjects));
router.patch("/projects/:id/review", (0, async_handler_1.asyncHandler)(adminController.reviewProject));
// User management
router.get("/users", (0, async_handler_1.asyncHandler)(adminController.users));
router.patch("/users/:id/status", (0, async_handler_1.asyncHandler)(adminController.updateUserStatus));
// Report management
router.get("/reports", (0, async_handler_1.asyncHandler)(adminController.reports));
router.patch("/reports/:id/review", (0, async_handler_1.asyncHandler)(adminController.reviewReport));
// Audit logs
router.get("/audit-logs", (0, async_handler_1.asyncHandler)(adminController.auditLogs));
exports.default = router;
//# sourceMappingURL=admin.routes.js.map