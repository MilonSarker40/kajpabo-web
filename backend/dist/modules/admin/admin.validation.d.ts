import { z } from "zod";
export declare const reviewSchema: z.ZodObject<{
    decision: z.ZodEnum<{
        APPROVE: "APPROVE";
        REJECT: "REJECT";
    }>;
    reason: z.ZodOptional<z.ZodString>;
}, z.core.$strict>;
export declare const userListSchema: z.ZodObject<{
    q: z.ZodOptional<z.ZodString>;
    role: z.ZodOptional<z.ZodEnum<{
        ADMIN: "ADMIN";
        CLIENT: "CLIENT";
        EMPLOYEE: "EMPLOYEE";
    }>>;
    status: z.ZodOptional<z.ZodEnum<{
        ACTIVE: "ACTIVE";
        DELETED: "DELETED";
        INACTIVE: "INACTIVE";
        SUSPENDED: "SUSPENDED";
    }>>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const updateUserStatusSchema: z.ZodObject<{
    status: z.ZodEnum<{
        ACTIVE: "ACTIVE";
        SUSPENDED: "SUSPENDED";
    }>;
    reason: z.ZodString;
}, z.core.$strict>;
export declare const reportListSchema: z.ZodObject<{
    status: z.ZodOptional<z.ZodEnum<{
        DISMISSED: "DISMISSED";
        PENDING: "PENDING";
        RESOLVED: "RESOLVED";
        REVIEWING: "REVIEWING";
    }>>;
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export declare const reviewReportSchema: z.ZodObject<{
    status: z.ZodEnum<{
        DISMISSED: "DISMISSED";
        RESOLVED: "RESOLVED";
        REVIEWING: "REVIEWING";
    }>;
    reason: z.ZodString;
}, z.core.$strict>;
export declare const auditLogSchema: z.ZodObject<{
    page: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
    limit: z.ZodDefault<z.ZodCoercedNumber<unknown>>;
}, z.core.$strip>;
export type ReviewInput = z.infer<typeof reviewSchema>;
export type UserListInput = z.infer<typeof userListSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type ReportListInput = z.infer<typeof reportListSchema>;
export type ReviewReportInput = z.infer<typeof reviewReportSchema>;
export type AuditLogInput = z.infer<typeof auditLogSchema>;
