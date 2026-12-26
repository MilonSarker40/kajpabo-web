"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateProposalSchema = exports.createProposalSchema = exports.projectSearchSchema = exports.updateProjectSchema = exports.createProjectSchema = void 0;
const zod_1 = require("zod");
// ==========================================
// COMMON VALIDATORS
// ==========================================
const budgetSchema = zod_1.z.number().finite().min(0).max(1_000_000_000);
// ==========================================
// PROJECT FIELDS
// ==========================================
const projectFields = {
    title: zod_1.z
        .string()
        .trim()
        .min(5, "Project title must be at least 5 characters")
        .max(180),
    description: zod_1.z
        .string()
        .trim()
        .min(30, "Description must be at least 30 characters")
        .max(20000),
    category: zod_1.z.string().trim().min(2).max(100).nullable().optional(),
    skills: zod_1.z.array(zod_1.z.string().trim().min(1).max(50)).max(30).default([]),
    budgetMin: budgetSchema.nullable().optional(),
    budgetMax: budgetSchema.nullable().optional(),
    deadline: zod_1.z.string().datetime({ offset: true }).nullable().optional(),
};
// ==========================================
// BUDGET VALIDATION
// ==========================================
const budgetRangeIsValid = (data) => data.budgetMin == null ||
    data.budgetMax == null ||
    data.budgetMin <= data.budgetMax;
// ==========================================
// CREATE PROJECT
// ==========================================
exports.createProjectSchema = zod_1.z
    .object(projectFields)
    .strict()
    .refine(budgetRangeIsValid, {
    message: "Minimum budget cannot exceed maximum budget",
    path: ["budgetMax"],
});
// ==========================================
// UPDATE PROJECT
// ==========================================
exports.updateProjectSchema = zod_1.z
    .object(projectFields)
    .partial()
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update a project",
})
    .refine(budgetRangeIsValid, {
    message: "Minimum budget cannot exceed maximum budget",
    path: ["budgetMax"],
});
// ==========================================
// PROJECT SEARCH
// ==========================================
exports.projectSearchSchema = zod_1.z.object({
    q: zod_1.z.string().trim().max(150).optional(),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(10),
});
// ==========================================
// CREATE PROPOSAL
// ==========================================
exports.createProposalSchema = zod_1.z
    .object({
    coverLetter: zod_1.z
        .string()
        .trim()
        .min(20, "Cover letter must be at least 20 characters")
        .max(5000),
    bidAmount: budgetSchema,
    deliveryDays: zod_1.z.number().int().min(1).max(365),
})
    .strict();
// ==========================================
// UPDATE PROPOSAL
// ==========================================
exports.updateProposalSchema = zod_1.z
    .object({
    status: zod_1.z.enum(["ACCEPTED", "REJECTED"]),
})
    .strict();
//# sourceMappingURL=project.validation.js.map