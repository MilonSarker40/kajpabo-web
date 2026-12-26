"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateApplicationStatusSchema = exports.createApplicationSchema = void 0;
const zod_1 = require("zod");
// ==========================================
// CLIENT-ALLOWED APPLICATION STATUSES
// ==========================================
const clientUpdatableStatuses = [
    "REVIEWING",
    "SHORTLISTED",
    "INTERVIEW",
    "ACCEPTED",
    "REJECTED",
];
// ==========================================
// CREATE APPLICATION SCHEMA
// EMPLOYEE ONLY
// ==========================================
exports.createApplicationSchema = zod_1.z
    .object({
    // Job ID
    jobId: zod_1.z.string().uuid("Invalid job ID"),
    // Application cover letter
    coverLetter: zod_1.z
        .string()
        .trim()
        .min(20, "Cover letter must be at least 20 characters")
        .max(5000, "Cover letter cannot exceed 5000 characters"),
    // Optional employee resume URL
    resumeUrl: zod_1.z
        .string()
        .url("Invalid resume URL")
        .max(2048, "Resume URL is too long")
        .optional(),
})
    .strict();
// ==========================================
// UPDATE APPLICATION STATUS SCHEMA
// CLIENT ONLY
// ==========================================
exports.updateApplicationStatusSchema = zod_1.z
    .object({
    status: zod_1.z.enum(clientUpdatableStatuses, {
        error: "Invalid application status",
    }),
})
    .strict();
//# sourceMappingURL=application.validation.js.map