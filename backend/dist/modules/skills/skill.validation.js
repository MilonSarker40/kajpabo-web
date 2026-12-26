"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.skillQuerySchema = exports.updateSkillSchema = exports.createSkillSchema = void 0;
const zod_1 = require("zod");
exports.createSkillSchema = zod_1.z.object({
    title: zod_1.z.string().min(5).max(150),
    category: zod_1.z.string().min(2).max(100),
    description: zod_1.z.string().min(30).max(10000),
    skills: zod_1.z.array(zod_1.z.string().min(1)).min(1).max(30),
    experience: zod_1.z.string().max(100).optional(),
    hourlyRate: zod_1.z.coerce.number().positive().optional(),
    currency: zod_1.z.string().default("BDT"),
    availability: zod_1.z.string().max(200).optional(),
});
exports.updateSkillSchema = exports.createSkillSchema.partial();
exports.skillQuerySchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().positive().default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(50).default(10),
    q: zod_1.z.string().optional(),
    category: zod_1.z.string().optional(),
});
//# sourceMappingURL=skill.validation.js.map