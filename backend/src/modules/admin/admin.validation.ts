import { z } from "zod";

// ==========================================
// JOB / PROJECT / SKILL SERVICE REVIEW
// ==========================================

export const reviewSchema = z
  .object({
    decision: z.enum(["APPROVE", "REJECT"]),

    reason: z.string().trim().max(1000).optional(),
  })
  .strict()
  .superRefine((data, ctx) => {
    if (
      data.decision === "REJECT" &&
      (!data.reason || data.reason.length < 3)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["reason"],
        message: "A rejection reason of at least 3 characters is required",
      });
    }
  });

// ==========================================
// USER LIST
// ==========================================

export const userListSchema = z.object({
  q: z.string().trim().max(150).optional(),

  role: z.enum(["CLIENT", "EMPLOYEE", "ADMIN"]).optional(),

  status: z.enum(["ACTIVE", "INACTIVE", "SUSPENDED", "DELETED"]).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ==========================================
// UPDATE USER STATUS
// ==========================================

export const updateUserStatusSchema = z
  .object({
    status: z.enum(["ACTIVE", "SUSPENDED"]),

    reason: z.string().trim().min(3).max(1000),
  })
  .strict();

// ==========================================
// REPORT LIST
// ==========================================

export const reportListSchema = z.object({
  status: z.enum(["PENDING", "REVIEWING", "RESOLVED", "DISMISSED"]).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ==========================================
// REVIEW REPORT
// ==========================================

export const reviewReportSchema = z
  .object({
    status: z.enum(["REVIEWING", "RESOLVED", "DISMISSED"]),

    reason: z.string().trim().min(3).max(1000),
  })
  .strict();

// ==========================================
// SKILL SERVICE ADMIN LIST
// ==========================================

export const skillListSchema = z.object({
  q: z.string().trim().max(150).optional(),

  status: z
    .enum(["DRAFT", "PENDING", "APPROVED", "REJECTED", "PAUSED"])
    .optional(),

  category: z.string().trim().min(2).max(100).optional(),

  district: z.string().trim().min(2).max(100).optional(),

  workMode: z.enum(["REMOTE", "ONSITE", "HYBRID"]).optional(),

  pricingType: z.enum(["HOURLY", "FIXED", "NEGOTIABLE"]).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ==========================================
// AUDIT LOG LIST
// ==========================================

export const auditLogSchema = z.object({
  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(100).default(20),
});

// ==========================================
// TYPES
// ==========================================

export type ReviewInput = z.infer<typeof reviewSchema>;
export type UserListInput = z.infer<typeof userListSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;
export type ReportListInput = z.infer<typeof reportListSchema>;
export type ReviewReportInput = z.infer<typeof reviewReportSchema>;
export type SkillListInput = z.infer<typeof skillListSchema>;
export type AuditLogInput = z.infer<typeof auditLogSchema>;
