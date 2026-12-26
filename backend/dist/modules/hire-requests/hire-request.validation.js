"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.respondHireRequestSchema = exports.createHireRequestSchema = void 0;
const zod_1 = require("zod");
// ==========================================
// CREATE HIRE REQUEST
// ==========================================
exports.createHireRequestSchema = zod_1.z
    .object({
    skillServiceId: zod_1.z.string().uuid("Invalid skill service ID"),
    title: zod_1.z
        .string()
        .trim()
        .min(5, "Title must be at least 5 characters")
        .max(150, "Title cannot exceed 150 characters"),
    description: zod_1.z
        .string()
        .trim()
        .min(20, "Description must be at least 20 characters")
        .max(5000, "Description cannot exceed 5000 characters"),
    budget: zod_1.z.coerce
        .number()
        .finite()
        .positive("Budget must be greater than zero")
        .max(1_000_000_000)
        .optional(),
    deadline: zod_1.z.coerce.date().optional(),
})
    .strict();
// ==========================================
// RESPOND TO HIRE REQUEST
// ==========================================
exports.respondHireRequestSchema = zod_1.z
    .object({
    decision: zod_1.z.enum(["ACCEPTED", "REJECTED"]),
})
    .strict();
//# sourceMappingURL=hire-request.validation.js.map