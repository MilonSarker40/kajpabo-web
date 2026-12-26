"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.auditLogSchema = exports.reviewReportSchema = exports.reportListSchema = exports.updateUserStatusSchema = exports.userListSchema = exports.reviewSchema = void 0;
const zod_1 = require("zod");
exports.reviewSchema = zod_1.z
    .object({
    decision: zod_1.z.enum(["APPROVE", "REJECT"]),
    reason: zod_1.z.string().trim().max(1000).optional(),
})
    .strict();
exports.userListSchema = zod_1.z.object({
    q: zod_1.z.string().trim().max(150).optional(),
    role: zod_1.z.enum(["CLIENT", "EMPLOYEE", "ADMIN"]).optional(),
    status: zod_1.z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "DELETED"]).optional(),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
});
exports.updateUserStatusSchema = zod_1.z
    .object({
    status: zod_1.z.enum(["ACTIVE", "SUSPENDED"]),
    reason: zod_1.z.string().trim().min(3).max(1000),
})
    .strict();
exports.reportListSchema = zod_1.z.object({
    status: zod_1.z.enum(["PENDING", "REVIEWING", "RESOLVED", "DISMISSED"]).optional(),
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
});
exports.reviewReportSchema = zod_1.z
    .object({
    status: zod_1.z.enum(["REVIEWING", "RESOLVED", "DISMISSED"]),
    reason: zod_1.z.string().trim().min(3).max(1000),
})
    .strict();
exports.auditLogSchema = zod_1.z.object({
    page: zod_1.z.coerce.number().int().min(1).default(1),
    limit: zod_1.z.coerce.number().int().min(1).max(100).default(20),
});
//# sourceMappingURL=admin.validation.js.map