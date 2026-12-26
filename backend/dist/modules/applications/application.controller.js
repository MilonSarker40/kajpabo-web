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
exports.apply = apply;
exports.listMine = listMine;
exports.listForJob = listForJob;
exports.updateStatus = updateStatus;
exports.withdraw = withdraw;
exports.getDraft = getDraft;
exports.saveDraft = saveDraft;
exports.deleteDraft = deleteDraft;
const api_error_1 = require("../../utils/api-error");
const application_validation_1 = require("./application.validation");
const application_draft_validation_1 = require("./application-draft.validation");
const applicationService = __importStar(require("./application.service"));
const applicationDraftService = __importStar(require("./application-draft.service"));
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
// APPLY FOR JOB
// EMPLOYEE ONLY
// ==========================================
async function apply(req, res) {
    const user = requireRole(req, "EMPLOYEE");
    const input = application_validation_1.createApplicationSchema.parse(req.body);
    const application = await applicationService.createApplication(user.id, input);
    return res.status(201).json({
        success: true,
        message: "Application submitted successfully",
        data: application,
    });
}
// ==========================================
// LIST MY APPLICATIONS
// EMPLOYEE ONLY
// ==========================================
async function listMine(req, res) {
    const user = requireRole(req, "EMPLOYEE");
    const applications = await applicationService.listMyApplications(user.id);
    return res.status(200).json({
        success: true,
        message: "Your applications fetched successfully",
        data: applications,
    });
}
// ==========================================
// LIST APPLICATIONS FOR CLIENT'S JOB
// CLIENT ONLY
// ==========================================
async function listForJob(req, res) {
    const user = requireRole(req, "CLIENT");
    const jobId = getParam(req, "jobId");
    const applications = await applicationService.listApplicationsForEmployer(user.id, jobId);
    return res.status(200).json({
        success: true,
        message: "Job applications fetched successfully",
        data: applications,
    });
}
// ==========================================
// UPDATE APPLICATION STATUS
// CLIENT ONLY
// ==========================================
async function updateStatus(req, res) {
    const user = requireRole(req, "CLIENT");
    const input = application_validation_1.updateApplicationStatusSchema.parse(req.body);
    const applicationId = getParam(req, "id");
    const application = await applicationService.updateApplicationStatus(user.id, applicationId, input);
    return res.status(200).json({
        success: true,
        message: "Application status updated successfully",
        data: application,
    });
}
// ==========================================
// WITHDRAW APPLICATION
// EMPLOYEE ONLY
// ==========================================
async function withdraw(req, res) {
    const user = requireRole(req, "EMPLOYEE");
    const applicationId = getParam(req, "id");
    const application = await applicationService.withdrawApplication(user.id, applicationId);
    return res.status(200).json({
        success: true,
        message: "Application withdrawn successfully",
        data: application,
    });
}
// ==========================================
// GET APPLICATION DRAFT
// EMPLOYEE ONLY
// ==========================================
async function getDraft(req, res) {
    const user = requireRole(req, "EMPLOYEE");
    const jobId = getParam(req, "jobId");
    const draft = await applicationDraftService.getApplicationDraft(user.id, jobId);
    return res.status(200).json({
        success: true,
        message: draft
            ? "Application draft loaded successfully"
            : "No application draft found",
        data: draft,
    });
}
// ==========================================
// SAVE APPLICATION DRAFT
// EMPLOYEE ONLY
// ==========================================
async function saveDraft(req, res) {
    const user = requireRole(req, "EMPLOYEE");
    const jobId = getParam(req, "jobId");
    const input = application_draft_validation_1.saveApplicationDraftSchema.parse(req.body);
    const draft = await applicationDraftService.saveApplicationDraft(user.id, jobId, input);
    return res.status(200).json({
        success: true,
        message: "Application draft saved successfully",
        data: draft,
    });
}
// ==========================================
// DELETE APPLICATION DRAFT
// EMPLOYEE ONLY
// ==========================================
async function deleteDraft(req, res) {
    const user = requireRole(req, "EMPLOYEE");
    const jobId = getParam(req, "jobId");
    const result = await applicationDraftService.deleteApplicationDraft(user.id, jobId);
    return res.status(200).json({
        success: true,
        message: "Application draft deleted successfully",
        data: result,
    });
}
//# sourceMappingURL=application.controller.js.map