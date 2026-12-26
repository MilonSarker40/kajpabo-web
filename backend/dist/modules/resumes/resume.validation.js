"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.resumeIdSchema = exports.createResumeSchema = void 0;
const zod_1 = require("zod");
exports.createResumeSchema = zod_1.z.object({
    title: zod_1.z
        .string()
        .trim()
        .min(2, "Resume title must be at least 2 characters")
        .max(100, "Resume title cannot exceed 100 characters"),
});
exports.resumeIdSchema = zod_1.z.object({
    id: zod_1.z.string().uuid("Invalid resume ID"),
});
//# sourceMappingURL=resume.validation.js.map