"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.jobSearchSchema = exports.updateJobSchema = exports.createJobSchema = void 0;
const zod_1 = require("zod");
const client_1 = require("@prisma/client");
// ==========================================
// COMMON VALIDATORS
// ==========================================
const optionalText = (max) => zod_1.z.string().trim().max(max).optional();
const salarySchema = zod_1.z
    .number()
    .finite()
    .min(0, "Salary cannot be negative")
    .max(1_000_000_000, "Salary is too large");
const applicationDeadlineSchema = zod_1.z
    .string()
    .datetime({ offset: true })
    .nullable()
    .optional();
// ==========================================
// JOB FIELDS
// ==========================================
const jobFields = {
    title: zod_1.z
        .string()
        .trim()
        .min(5, "Job title must be at least 5 characters")
        .max(180, "Job title cannot exceed 180 characters"),
    description: zod_1.z
        .string()
        .trim()
        .min(30, "Description must be at least 30 characters")
        .max(20000, "Description cannot exceed 20000 characters"),
    category: zod_1.z
        .string()
        .trim()
        .min(2, "Category is required")
        .max(100, "Category cannot exceed 100 characters"),
    employmentType: zod_1.z.nativeEnum(client_1.EmploymentType),
    district: optionalText(100),
    salaryMin: salarySchema.nullable().optional(),
    salaryMax: salarySchema.nullable().optional(),
    applicationDeadline: applicationDeadlineSchema,
};
// ==========================================
// SALARY RANGE VALIDATION
// ==========================================
function validateSalaryRange(data) {
    return (data.salaryMin == null ||
        data.salaryMax == null ||
        data.salaryMin <= data.salaryMax);
}
// ==========================================
// CREATE JOB SCHEMA
// ==========================================
exports.createJobSchema = zod_1.z
    .object(jobFields)
    .strict()
    .refine(validateSalaryRange, {
    message: "Minimum salary cannot exceed maximum salary",
    path: ["salaryMax"],
});
// ==========================================
// UPDATE JOB SCHEMA
// ==========================================
exports.updateJobSchema = zod_1.z
    .object(jobFields)
    .partial()
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update a job",
})
    .refine(validateSalaryRange, {
    message: "Minimum salary cannot exceed maximum salary",
    path: ["salaryMax"],
});
// ==========================================
// JOB SEARCH SCHEMA
// ==========================================
exports.jobSearchSchema = zod_1.z.object({
    q: zod_1.z.string().trim().max(150).optional(),
    category: zod_1.z.string().trim().max(100).optional(),
    district: zod_1.z.string().trim().max(100).optional(),
    employmentType: zod_1.z.nativeEnum(client_1.EmploymentType).optional(),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(10),
});
//# sourceMappingURL=job.validation.js.map