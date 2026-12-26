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
const projectController = __importStar(require("./project.controller"));
const auth_middleware_1 = require("../../middleware/auth.middleware");
const async_handler_1 = require("../../utils/async-handler");
const router = (0, express_1.Router)();
// ==========================================
// PUBLIC ROUTES
// ==========================================
// GET /api/v1/projects
// Get all open projects
router.get("/", (0, async_handler_1.asyncHandler)(projectController.listProjects));
// ==========================================
// CLIENT: MY PROJECTS
// ==========================================
// GET /api/v1/projects/mine/list
router.get("/mine/list", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(projectController.listMine));
// ==========================================
// EMPLOYEE: MY PROPOSALS
// ==========================================
// GET /api/v1/projects/mine/proposals
router.get("/mine/proposals", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(projectController.listMyProposals));
// ==========================================
// CLIENT: CREATE PROJECT
// ==========================================
// POST /api/v1/projects
router.post("/", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(projectController.createProject));
// ==========================================
// CLIENT: UPDATE PROJECT
// ==========================================
// PATCH /api/v1/projects/:id
router.patch("/:id", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(projectController.updateProject));
// ==========================================
// CLIENT: SUBMIT PROJECT FOR ADMIN REVIEW
// ==========================================
// POST /api/v1/projects/:id/submit
router.post("/:id/submit", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(projectController.submitProject));
// ==========================================
// EMPLOYEE: CREATE PROPOSAL
// ==========================================
// POST /api/v1/projects/:id/proposals
router.post("/:id/proposals", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(projectController.createProposal));
// ==========================================
// CLIENT: LIST PROJECT PROPOSALS
// ==========================================
// GET /api/v1/projects/:id/proposals
router.get("/:id/proposals", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(projectController.listProposals));
// ==========================================
// CLIENT: ACCEPT / REJECT PROPOSAL
// ==========================================
// PATCH /api/v1/projects/:id/proposals/:proposalId
router.patch("/:id/proposals/:proposalId", auth_middleware_1.authenticate, (0, async_handler_1.asyncHandler)(projectController.decideProposal));
// ==========================================
// PUBLIC: PROJECT DETAILS
// Dynamic route must remain last
// ==========================================
// GET /api/v1/projects/:id
router.get("/:id", (0, async_handler_1.asyncHandler)(projectController.getProject));
exports.default = router;
//# sourceMappingURL=project.routes.js.map