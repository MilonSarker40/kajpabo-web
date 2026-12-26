"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteResume = exports.setDefaultResume = exports.getMyResumes = exports.createResume = exports.getResumeById = void 0;
const promises_1 = __importDefault(require("fs/promises"));
const path_1 = __importDefault(require("path"));
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// CONFIGURATION
// ==========================================
const RESUME_UPLOAD_DIR = path_1.default.join(process.cwd(), "uploads", "resumes");
const MAX_RESUMES = 10;
// ==========================================
// HELPER: DELETE PHYSICAL FILE
// ==========================================
const removeResumeFile = async (fileUrl) => {
    const safeFilename = path_1.default.basename(fileUrl);
    const filePath = path_1.default.join(RESUME_UPLOAD_DIR, safeFilename);
    try {
        await promises_1.default.unlink(filePath);
    }
    catch (error) {
        const fileError = error;
        if (fileError.code !== "ENOENT") {
            throw error;
        }
    }
};
// ==========================================
// HELPER: CHECK EMPLOYEE
// ==========================================
const validateEmployee = async (userId) => {
    const user = await prisma_1.prisma.user.findUnique({
        where: {
            id: userId,
        },
        select: {
            id: true,
            role: true,
            status: true,
        },
    });
    if (!user) {
        throw new api_error_1.ApiError(404, "User not found");
    }
    if (user.role !== "EMPLOYEE") {
        throw new api_error_1.ApiError(403, "Only employees can manage resumes");
    }
    if (user.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    return user;
};
// ==========================================
// HELPER: GET OWN RESUME
// ==========================================
const getResumeById = async (userId, resumeId) => {
    const resume = await prisma_1.prisma.resume.findFirst({
        where: {
            id: resumeId,
            userId,
        },
    });
    if (!resume) {
        throw new api_error_1.ApiError(404, "Resume not found");
    }
    return resume;
};
exports.getResumeById = getResumeById;
// ==========================================
// CREATE RESUME
// POST /api/v1/resumes
// ==========================================
const createResume = async (userId, title, file) => {
    await validateEmployee(userId);
    const resumeCount = await prisma_1.prisma.resume.count({
        where: {
            userId,
        },
    });
    if (resumeCount >= MAX_RESUMES) {
        throw new api_error_1.ApiError(400, `Maximum ${MAX_RESUMES} resumes are allowed`);
    }
    const fileUrl = `/uploads/resumes/${file.filename}`;
    const resume = await prisma_1.prisma.$transaction(async (tx) => {
        const currentCount = await tx.resume.count({
            where: {
                userId,
            },
        });
        if (currentCount >= MAX_RESUMES) {
            throw new api_error_1.ApiError(400, `Maximum ${MAX_RESUMES} resumes are allowed`);
        }
        return tx.resume.create({
            data: {
                userId,
                title,
                fileUrl,
                isDefault: currentCount === 0,
            },
        });
    });
    return resume;
};
exports.createResume = createResume;
// ==========================================
// GET MY RESUMES
// GET /api/v1/resumes
// ==========================================
const getMyResumes = async (userId) => {
    await validateEmployee(userId);
    const resumes = await prisma_1.prisma.resume.findMany({
        where: {
            userId,
        },
        orderBy: [
            {
                isDefault: "desc",
            },
            {
                createdAt: "desc",
            },
        ],
    });
    return resumes;
};
exports.getMyResumes = getMyResumes;
// ==========================================
// SET DEFAULT RESUME
// PATCH /api/v1/resumes/:id/default
// ==========================================
const setDefaultResume = async (userId, resumeId) => {
    await validateEmployee(userId);
    const resume = await (0, exports.getResumeById)(userId, resumeId);
    if (resume.isDefault) {
        return resume;
    }
    await prisma_1.prisma.$transaction(async (tx) => {
        // Remove previous default
        await tx.resume.updateMany({
            where: {
                userId,
                isDefault: true,
            },
            data: {
                isDefault: false,
            },
        });
        // Set selected resume as default
        await tx.resume.update({
            where: {
                id: resumeId,
            },
            data: {
                isDefault: true,
            },
        });
    });
    const updatedResume = await prisma_1.prisma.resume.findFirst({
        where: {
            id: resumeId,
            userId,
        },
    });
    if (!updatedResume) {
        throw new api_error_1.ApiError(404, "Resume not found after update");
    }
    return updatedResume;
};
exports.setDefaultResume = setDefaultResume;
// ==========================================
// DELETE RESUME
// DELETE /api/v1/resumes/:id
// ==========================================
const deleteResume = async (userId, resumeId) => {
    await validateEmployee(userId);
    const resume = await (0, exports.getResumeById)(userId, resumeId);
    // Check whether this resume is used in applications
    const applicationCount = await prisma_1.prisma.application.count({
        where: {
            employeeId: userId,
            resumeUrl: resume.fileUrl,
        },
    });
    if (applicationCount > 0) {
        throw new api_error_1.ApiError(409, "This resume is attached to existing applications and cannot be deleted");
    }
    // Delete database record and assign a new default
    await prisma_1.prisma.$transaction(async (tx) => {
        await tx.resume.delete({
            where: {
                id: resumeId,
            },
        });
        if (resume.isDefault) {
            const nextResume = await tx.resume.findFirst({
                where: {
                    userId,
                },
                orderBy: {
                    createdAt: "desc",
                },
            });
            if (nextResume) {
                await tx.resume.update({
                    where: {
                        id: nextResume.id,
                    },
                    data: {
                        isDefault: true,
                    },
                });
            }
        }
    });
    // Delete physical file after database transaction succeeds
    try {
        await removeResumeFile(resume.fileUrl);
    }
    catch (error) {
        console.error("Resume database record deleted, but physical file cleanup failed:", {
            resumeId,
            fileUrl: resume.fileUrl,
            error,
        });
    }
    return {
        id: resume.id,
        message: "Resume deleted successfully",
    };
};
exports.deleteResume = deleteResume;
//# sourceMappingURL=resume.service.js.map