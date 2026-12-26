"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.getApplicationDraft = getApplicationDraft;
exports.saveApplicationDraft = saveApplicationDraft;
exports.deleteApplicationDraft = deleteApplicationDraft;
const prisma_1 = require("../../config/prisma");
const api_error_1 = require("../../utils/api-error");
// ==========================================
// VERIFY EMPLOYEE
// ==========================================
async function verifyEmployee(employeeId) {
    const user = await prisma_1.prisma.user.findUnique({
        where: { id: employeeId },
        select: {
            id: true,
            role: true,
            status: true,
            phoneVerified: true,
        },
    });
    if (!user || user.role !== "EMPLOYEE") {
        throw new api_error_1.ApiError(403, "Only employees can manage application drafts");
    }
    if (user.status !== "ACTIVE") {
        throw new api_error_1.ApiError(403, "Your account is not active");
    }
    if (!user.phoneVerified) {
        throw new api_error_1.ApiError(403, "Please verify your phone number first");
    }
    return user;
}
// ==========================================
// VERIFY JOB
// ==========================================
async function verifyJob(jobId) {
    const job = await prisma_1.prisma.job.findUnique({
        where: { id: jobId },
        select: {
            id: true,
            title: true,
            status: true,
            applicationDeadline: true,
        },
    });
    if (!job || job.status !== "PUBLISHED") {
        throw new api_error_1.ApiError(404, "Job not found or no longer available");
    }
    if (job.applicationDeadline &&
        job.applicationDeadline.getTime() < Date.now()) {
        throw new api_error_1.ApiError(400, "Application deadline has passed");
    }
    return job;
}
// ==========================================
// CHECK EXISTING APPLICATION
// ==========================================
async function checkExistingApplication(jobId, employeeId) {
    const application = await prisma_1.prisma.application.findUnique({
        where: {
            jobId_employeeId: {
                jobId,
                employeeId,
            },
        },
        select: {
            id: true,
            status: true,
        },
    });
    if (application) {
        throw new api_error_1.ApiError(409, "You have already applied for this job");
    }
}
// ==========================================
// GET APPLICATION DRAFT
// ==========================================
async function getApplicationDraft(employeeId, jobId) {
    await verifyEmployee(employeeId);
    await verifyJob(jobId);
    await checkExistingApplication(jobId, employeeId);
    const draft = await prisma_1.prisma.applicationDraft.findUnique({
        where: {
            jobId_employeeId: {
                jobId,
                employeeId,
            },
        },
        select: {
            id: true,
            jobId: true,
            employeeId: true,
            formData: true,
            currentStep: true,
            createdAt: true,
            updatedAt: true,
        },
    });
    return draft;
}
// ==========================================
// SAVE / UPDATE APPLICATION DRAFT
// ==========================================
async function saveApplicationDraft(employeeId, jobId, input) {
    await verifyEmployee(employeeId);
    await verifyJob(jobId);
    await checkExistingApplication(jobId, employeeId);
    const formData = input.formData;
    const draft = await prisma_1.prisma.applicationDraft.upsert({
        where: {
            jobId_employeeId: {
                jobId,
                employeeId,
            },
        },
        create: {
            jobId,
            employeeId,
            formData,
            currentStep: input.currentStep,
        },
        update: {
            formData,
            currentStep: input.currentStep,
        },
        select: {
            id: true,
            jobId: true,
            employeeId: true,
            formData: true,
            currentStep: true,
            createdAt: true,
            updatedAt: true,
        },
    });
    return draft;
}
// ==========================================
// DELETE APPLICATION DRAFT
// ==========================================
async function deleteApplicationDraft(employeeId, jobId) {
    await verifyEmployee(employeeId);
    const result = await prisma_1.prisma.applicationDraft.deleteMany({
        where: {
            jobId,
            employeeId,
        },
    });
    return {
        deleted: result.count > 0,
    };
}
//# sourceMappingURL=application-draft.service.js.map