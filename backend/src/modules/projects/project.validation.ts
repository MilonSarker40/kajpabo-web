import { z } from "zod";

// ==========================================
// COMMON VALIDATORS
// ==========================================

const budgetSchema = z.number().finite().min(0).max(1_000_000_000);

// ==========================================
// PROJECT FIELDS
// ==========================================

const projectFields = {
  title: z
    .string()
    .trim()
    .min(5, "Project title must be at least 5 characters")
    .max(180),

  description: z
    .string()
    .trim()
    .min(30, "Description must be at least 30 characters")
    .max(20000),

  category: z.string().trim().min(2).max(100).nullable().optional(),

  skills: z.array(z.string().trim().min(1).max(50)).max(30).default([]),

  budgetMin: budgetSchema.nullable().optional(),

  budgetMax: budgetSchema.nullable().optional(),

  deadline: z.string().datetime({ offset: true }).nullable().optional(),
};

// ==========================================
// BUDGET VALIDATION
// ==========================================

const budgetRangeIsValid = (data: {
  budgetMin?: number | null;
  budgetMax?: number | null;
}) =>
  data.budgetMin == null ||
  data.budgetMax == null ||
  data.budgetMin <= data.budgetMax;

// ==========================================
// CREATE PROJECT
// ==========================================

export const createProjectSchema = z
  .object(projectFields)
  .strict()
  .refine(budgetRangeIsValid, {
    message: "Minimum budget cannot exceed maximum budget",
    path: ["budgetMax"],
  });

// ==========================================
// UPDATE PROJECT
// ==========================================

export const updateProjectSchema = z
  .object(projectFields)
  .partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, {
    message: "At least one field is required to update a project",
  })
  .refine(budgetRangeIsValid, {
    message: "Minimum budget cannot exceed maximum budget",
    path: ["budgetMax"],
  });

// ==========================================
// PROJECT SEARCH
// ==========================================

export const projectSearchSchema = z.object({
  q: z.string().trim().max(150).optional(),

  page: z.coerce.number().int().min(1).default(1),

  limit: z.coerce.number().int().min(1).max(50).default(10),
});

// ==========================================
// CREATE PROPOSAL
// ==========================================

export const createProposalSchema = z
  .object({
    coverLetter: z
      .string()
      .trim()
      .min(20, "Cover letter must be at least 20 characters")
      .max(5000),

    bidAmount: budgetSchema,

    deliveryDays: z.number().int().min(1).max(365),
  })
  .strict();

// ==========================================
// UPDATE PROPOSAL
// ==========================================

export const updateProposalSchema = z
  .object({
    status: z.enum(["ACCEPTED", "REJECTED"]),
  })
  .strict();

// ==========================================
// TYPESCRIPT TYPES
// ==========================================

export type CreateProjectInput = z.infer<typeof createProjectSchema>;

export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;

export type ProjectSearchInput = z.infer<typeof projectSearchSchema>;

export type CreateProposalInput = z.infer<typeof createProposalSchema>;

export type UpdateProposalInput = z.infer<typeof updateProposalSchema>;
