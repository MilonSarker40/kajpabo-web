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
exports.getDraft = getDraft;
exports.saveDraft = saveDraft;
exports.deleteDraft = deleteDraft;
const api_error_1 = require("../../utils/api-error");
const application_draft_validation_1 = require("./application-draft.validation");
const applicationDraftService = __importStar(require("./application-draft.service"));
// ==========================================
// AUTH USER
// ==========================================
function requireEmployee(req) {
    const user = req.user;
    if (!user?.id) {
        throw new api_error_1.ApiError(401, "Authentication required");
    }
    if (user.role !== "EMPLOYEE") {
        throw new api_error_1.ApiError(403, "Only employees can manage drafts");
    }
    return user;
}
// ==========================================
// PARAMETER
// ==========================================
function getJobId(req) {
    const jobId = req.params.jobId;
    if (typeof jobId !== "string" || !jobId.trim()) {
        throw new api_error_1.ApiError(400, "Invalid job ID");
    }
    return jobId;
}
// ==========================================
// GET DRAFT
// ==========================================
async function getDraft(req, res) {
    const user = requireEmployee(req);
    const jobId = getJobId(req);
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
// SAVE DRAFT
// ==========================================
async function saveDraft(req, res) {
    const user = requireEmployee(req);
    const jobId = getJobId(req);
    const input = application_draft_validation_1.saveApplicationDraftSchema.parse(req.body);
    const draft = await applicationDraftService.saveApplicationDraft(user.id, jobId, input);
    return res.status(200).json({
        success: true,
        message: "Application draft saved successfully",
        data: draft,
    });
}
// ==========================================
// DELETE DRAFT
// ==========================================
async function deleteDraft(req, res) {
    const user = requireEmployee(req);
    const jobId = getJobId(req);
    const result = await applicationDraftService.deleteApplicationDraft(user.id, jobId);
    return res.status(200).json({
        success: true,
        message: "Application draft deleted successfully",
        data: result,
    });
}
//# sourceMappingURL=application-draft.controller.js.map