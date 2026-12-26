"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateJobCategorySchema = exports.createJobCategorySchema = void 0;
const zod_1 = require("zod");
exports.createJobCategorySchema = zod_1.z.object({
    name: zod_1.z
        .string()
        .trim()
        .min(2, "Category name must be at least 2 characters")
        .max(100, "Category name cannot exceed 100 characters"),
});
exports.updateJobCategorySchema = zod_1.z
    .object({
    name: zod_1.z.string().trim().min(2).max(100).optional(),
    isActive: zod_1.z.boolean().optional(),
})
    .strict()
    .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required",
});
//# sourceMappingURL=job-category.validation.js.map