"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.publicProfileParamsSchema = exports.profileProgressSchema = exports.updateProfileSchema = void 0;
const zod_1 = require("zod");
const jsonObjectSchema = zod_1.z.record(zod_1.z.string(), zod_1.z.unknown());
exports.updateProfileSchema = zod_1.z
    .object({
    headline: zod_1.z.string().trim().max(150).nullable().optional(),
    summary: zod_1.z.string().trim().max(5000).nullable().optional(),
    dateOfBirth: zod_1.z
        .string()
        .datetime({ offset: true })
        .transform((value) => new Date(value))
        .nullable()
        .optional(),
    district: zod_1.z.string().trim().max(100).nullable().optional(),
    address: zod_1.z.string().trim().max(500).nullable().optional(),
    skills: zod_1.z.array(zod_1.z.string().trim().min(1).max(60)).max(50).optional(),
    education: zod_1.z.unknown().optional(),
    experience: zod_1.z.unknown().optional(),
    portfolioUrl: zod_1.z.string().url().nullable().optional(),
    availability: zod_1.z.string().trim().max(100).nullable().optional(),
    draftData: jsonObjectSchema.nullable().optional(),
    completedSteps: zod_1.z.number().int().min(0).max(10).optional(),
})
    .strict();
exports.profileProgressSchema = zod_1.z
    .object({
    completedSteps: zod_1.z.number().int().min(0).max(10),
})
    .strict();
exports.publicProfileParamsSchema = zod_1.z.object({
    userId: zod_1.z.string().uuid("Invalid user ID"),
});
//# sourceMappingURL=profile.validation.js.map