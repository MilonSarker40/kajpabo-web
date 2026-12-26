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
const profileController = __importStar(require("./profile.controller"));
// আপনার project-এ folder-এর নাম middleware (singular)
const auth_middleware_1 = require("../../middleware/auth.middleware");
const router = (0, express_1.Router)();
// ==========================================
// ASYNC HANDLER
// Express 4 async error handling
// ==========================================
const asyncHandler = (handler) => {
    return (req, res, next) => {
        Promise.resolve(handler(req, res, next)).catch(next);
    };
};
// ==========================================
// PROTECTED PROFILE ROUTES
// ==========================================
// Get logged-in user's profile
router.get("/me", auth_middleware_1.authenticate, asyncHandler(profileController.getMe));
// Update logged-in user's profile
router.patch("/me", auth_middleware_1.authenticate, asyncHandler(profileController.updateMe));
// Save profile completion progress
router.patch("/me/progress", auth_middleware_1.authenticate, asyncHandler(profileController.updateProgress));
// ==========================================
// PUBLIC PROFILE ROUTE
// ==========================================
// Get public employee profile by user ID
router.get("/:userId", asyncHandler(profileController.getPublic));
// ==========================================
// EXPORT ROUTER
// ==========================================
exports.default = router;
//# sourceMappingURL=profile.routes.js.map