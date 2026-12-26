"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateCompanySchema = exports.createCompanySchema = void 0;
const zod_1 = require("zod");
// ==========================================
// OPTIONAL TEXT VALIDATION
// ==========================================
const optionalText = (maxLength) => zod_1.z.preprocess((value) => {
    if (typeof value === "string" && value.trim() === "") {
        return null;
    }
    return value;
}, zod_1.z
    .string()
    .trim()
    .max(maxLength, `Maximum ${maxLength} characters allowed`)
    .nullable()
    .optional());
// ==========================================
// OPTIONAL WEBSITE VALIDATION
// ==========================================
const optionalWebsite = zod_1.z.preprocess((value) => {
    if (typeof value === "string" && value.trim() === "") {
        return null;
    }
    return value;
}, zod_1.z.string().trim().url("Please enter a valid website URL").nullable().optional());
// ==========================================
// CREATE COMPANY SCHEMA
// ==========================================
exports.createCompanySchema = zod_1.z
    .object({
    name: zod_1.z
        .string()
        .trim()
        .min(2, "Company name must be at least 2 characters")
        .max(150, "Company name cannot exceed 150 characters"),
    description: optionalText(5000),
    website: optionalWebsite,
    industry: optionalText(100),
    size: optionalText(50),
    address: optionalText(255),
    district: optionalText(100),
})
    .strict();
// ==========================================
// UPDATE COMPANY SCHEMA
// ==========================================
exports.updateCompanySchema = exports.createCompanySchema
    .partial()
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update company profile",
});
//# sourceMappingURL=company.validation.js.map