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
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteResumeController = exports.setDefaultResumeController = exports.getMyResumesController = exports.uploadResumeController = void 0;
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const resume_validation_1 = require("./resume.validation");
const resumeService = __importStar(require("./resume.service"));
const api_error_1 = require("../../utils/api-error");
// ==========================================
// HELPER: REMOVE UPLOADED FILE
// ==========================================
const removeUploadedFile = async (filename) => {
    if (!filename)
        return;
    const safeFilename = path_1.default.basename(filename);
    const filePath = path_1.default.join(process.cwd(), "uploads", "resumes", safeFilename);
    try {
        await promises_1.default.unlink(filePath);
    }
    catch (error) {
        const fileError = error;
        if (fileError.code !== "ENOENT") {
            // Cleanup failure should not hide the original error.
            console.error("Resume file cleanup failed:", fileError);
        }
    }
};
// ==========================================
// HELPER: GET AUTHENTICATED USER ID
// ==========================================
const getUserId = (req) => {
    if (!req.user?.id) {
        throw new api_error_1.ApiError(401, "Authentication required");
    }
    return req.user.id;
};
// ==========================================
// UPLOAD RESUME
// POST /api/v1/resumes
// ==========================================
const uploadResumeController = async (req, res, next) => {
    try {
        const userId = getUserId(req);
        if (!req.file) {
            throw new api_error_1.ApiError(400, "Please select a resume file");
        }
        // Validate request body
        const validation = resume_validation_1.createResumeSchema.safeParse(req.body);
        if (!validation.success) {
            await removeUploadedFile(req.file.filename);
            res.status(400).json({
                success: false,
                message: "Validation failed",
                errors: validation.error.flatten().fieldErrors,
            });
            return;
        }
        // Create resume in database
        const resume = await resumeService.createResume(userId, validation.data.title, req.file);
        res.status(201).json({
            success: true,
            message: "Resume uploaded successfully",
            data: resume,
        });
    }
    catch (error) {
        // Remove uploaded file if database operation fails
        await removeUploadedFile(req.file?.filename);
        next(error);
    }
};
exports.uploadResumeController = uploadResumeController;
// ==========================================
// GET MY RESUMES
// GET /api/v1/resumes
// ==========================================
const getMyResumesController = async (req, res, next) => {
    try {
        const userId = getUserId(req);
        const resumes = await resumeService.getMyResumes(userId);
        res.status(200).json({
            success: true,
            message: "Resumes fetched successfully",
            data: resumes,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.getMyResumesController = getMyResumesController;
// ==========================================
// SET DEFAULT RESUME
// PATCH /api/v1/resumes/:id/default
// ==========================================
const setDefaultResumeController = async (req, res, next) => {
    try {
        const userId = getUserId(req);
        // Validate resume ID
        const validation = resume_validation_1.resumeIdSchema.safeParse(req.params);
        if (!validation.success) {
            throw new api_error_1.ApiError(400, "Invalid resume ID");
        }
        const resume = await resumeService.setDefaultResume(userId, validation.data.id);
        res.status(200).json({
            success: true,
            message: "Default resume updated successfully",
            data: resume,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.setDefaultResumeController = setDefaultResumeController;
// ==========================================
// DELETE RESUME
// DELETE /api/v1/resumes/:id
// ==========================================
const deleteResumeController = async (req, res, next) => {
    try {
        const userId = getUserId(req);
        // Validate resume ID
        const validation = resume_validation_1.resumeIdSchema.safeParse(req.params);
        if (!validation.success) {
            throw new api_error_1.ApiError(400, "Invalid resume ID");
        }
        const result = await resumeService.deleteResume(userId, validation.data.id);
        res.status(200).json({
            success: true,
            message: result.message,
            data: null,
        });
    }
    catch (error) {
        next(error);
    }
};
exports.deleteResumeController = deleteResumeController;
//# sourceMappingURL=resume.controller.js.map