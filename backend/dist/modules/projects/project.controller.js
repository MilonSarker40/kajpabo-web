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
exports.listProjects = listProjects;
exports.getProject = getProject;
exports.createProject = createProject;
exports.updateProject = updateProject;
exports.submitProject = submitProject;
exports.listMine = listMine;
exports.createProposal = createProposal;
exports.listMyProposals = listMyProposals;
exports.listProposals = listProposals;
exports.decideProposal = decideProposal;
const api_error_1 = require("../../utils/api-error");
const project_validation_1 = require("./project.validation");
const projectService = __importStar(require("./project.service"));
// ==========================================
// AUTHENTICATED USER
// ==========================================
function requireUser(req) {
    if (!req.user?.id) {
        throw new api_error_1.ApiError(401, "Authentication required");
    }
    return req.user;
}
// ==========================================
// ROLE VALIDATION
// ==========================================
function requireRole(req, role) {
    const user = requireUser(req);
    if (user.role !== role) {
        throw new api_error_1.ApiError(403, `Only ${role.toLowerCase()} accounts can perform this action`);
    }
    return user;
}
// ==========================================
// ROUTE PARAMETER
// ==========================================
function getParam(req, key) {
    const value = req.params[key];
    if (typeof value === "string" && value.trim()) {
        return value;
    }
    if (Array.isArray(value) && typeof value[0] === "string") {
        return value[0];
    }
    throw new api_error_1.ApiError(400, `Invalid route parameter: ${key}`);
}
// ==========================================
// PUBLIC PROJECTS
// ==========================================
// GET /api/v1/projects
async function listProjects(req, res) {
    const query = project_validation_1.projectSearchSchema.parse(req.query);
    const result = await projectService.listOpenProjects(query);
    return res.status(200).json({
        success: true,
        message: "Projects fetched successfully",
        data: result,
    });
}
// ==========================================
// GET SINGLE PROJECT
// PUBLIC
// ==========================================
// GET /api/v1/projects/:id
async function getProject(req, res) {
    const project = await projectService.getOpenProject(getParam(req, "id"));
    return res.status(200).json({
        success: true,
        message: "Project fetched successfully",
        data: project,
    });
}
// ==========================================
// CREATE PROJECT
// CLIENT ONLY
// ==========================================
// POST /api/v1/projects
async function createProject(req, res) {
    const user = requireRole(req, "CLIENT");
    const input = project_validation_1.createProjectSchema.parse(req.body);
    const project = await projectService.createProject(user.id, input);
    return res.status(201).json({
        success: true,
        message: "Project created as draft",
        data: project,
    });
}
// ==========================================
// UPDATE PROJECT
// CLIENT ONLY
// ==========================================
// PATCH /api/v1/projects/:id
async function updateProject(req, res) {
    const user = requireRole(req, "CLIENT");
    const input = project_validation_1.updateProjectSchema.parse(req.body);
    const project = await projectService.updateProject(getParam(req, "id"), user.id, input);
    return res.status(200).json({
        success: true,
        message: "Project updated successfully",
        data: project,
    });
}
// ==========================================
// SUBMIT PROJECT FOR ADMIN REVIEW
// CLIENT ONLY
// ==========================================
// POST /api/v1/projects/:id/submit
async function submitProject(req, res) {
    const user = requireRole(req, "CLIENT");
    const project = await projectService.submitProject(getParam(req, "id"), user.id);
    return res.status(200).json({
        success: true,
        message: "Project submitted for admin review",
        data: project,
    });
}
// ==========================================
// LIST MY PROJECTS
// CLIENT ONLY
// ==========================================
// GET /api/v1/projects/mine/list
async function listMine(req, res) {
    const user = requireRole(req, "CLIENT");
    const projects = await projectService.listMyProjects(user.id);
    return res.status(200).json({
        success: true,
        message: "Your projects fetched successfully",
        data: projects,
    });
}
// ==========================================
// CREATE PROPOSAL
// EMPLOYEE ONLY
// ==========================================
// POST /api/v1/projects/:id/proposals
async function createProposal(req, res) {
    const user = requireRole(req, "EMPLOYEE");
    const input = project_validation_1.createProposalSchema.parse(req.body);
    const proposal = await projectService.createProposal(user.id, getParam(req, "id"), input);
    return res.status(201).json({
        success: true,
        message: "Proposal submitted successfully",
        data: proposal,
    });
}
// ==========================================
// LIST MY PROPOSALS
// EMPLOYEE ONLY
// ==========================================
// GET /api/v1/projects/mine/proposals
async function listMyProposals(req, res) {
    const user = requireRole(req, "EMPLOYEE");
    const proposals = await projectService.listMyProposals(user.id);
    return res.status(200).json({
        success: true,
        message: "Your proposals fetched successfully",
        data: proposals,
    });
}
// ==========================================
// LIST PROJECT PROPOSALS
// CLIENT ONLY
// ==========================================
// GET /api/v1/projects/:id/proposals
async function listProposals(req, res) {
    const user = requireRole(req, "CLIENT");
    const proposals = await projectService.listProjectProposals(user.id, getParam(req, "id"));
    return res.status(200).json({
        success: true,
        message: "Proposals fetched successfully",
        data: proposals,
    });
}
// ==========================================
// ACCEPT / REJECT PROPOSAL
// CLIENT ONLY
// ==========================================
// PATCH /api/v1/projects/:id/proposals/:proposalId
async function decideProposal(req, res) {
    const user = requireRole(req, "CLIENT");
    const input = project_validation_1.updateProposalSchema.parse(req.body);
    const proposal = await projectService.decideProposal(user.id, getParam(req, "id"), getParam(req, "proposalId"), input);
    return res.status(200).json({
        success: true,
        message: `Proposal ${input.status.toLowerCase()} successfully`,
        data: proposal,
    });
}
//# sourceMappingURL=project.controller.js.map